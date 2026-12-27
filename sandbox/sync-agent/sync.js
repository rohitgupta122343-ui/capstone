import "dotenv/config"
import chokidar from 'chokidar';
import {
    DeleteObjectCommand,
    GetObjectCommand,
    ListObjectsV2Command,
    PutObjectCommand,
    S3Client
} from '@aws-sdk/client-s3';
import fs from 'node:fs';
import path from 'node:path';
import { pipeline } from 'node:stream/promises';

const s3Client = new S3Client({ region: process.env.AWS_REGION });

const projectId = process.env.PROJECT_ID
const bucketName = process.env.S3_BUCKET_NAME || 'codespace-buckets'
const localDirectory = process.env.LOCAL_DIRECTORY || '/workspace'
const ignoredPaths = /(^|[\\/])(?:\.git|node_modules)(?:[\\/]|$)|(^|[\\/])\.env(?:\.[^\\/]+)?$/

if (!projectId) {
    throw new Error('PROJECT_ID must be set before starting the sync agent');
}

function getS3Key(filePath) {
    const relativePath = path.relative(localDirectory, filePath);
    return `${projectId}/${relativePath.split(path.sep).join('/')}`;
}

function isIgnored(filePath) {
    return ignoredPaths.test(path.relative(localDirectory, filePath));
}

async function getLocalFiles(directory) {
    const files = [];
    const entries = await fs.promises.readdir(directory, { withFileTypes: true });

    for (const entry of entries) {
        const entryPath = path.join(directory, entry.name);
        if (isIgnored(entryPath)) continue;

        if (entry.isDirectory()) {
            files.push(...await getLocalFiles(entryPath));
        } else if (entry.isFile()) {
            files.push(entryPath);
        }
    }

    return files;
}

async function uploadFile(filePath) {
    const key = getS3Key(filePath);
    await s3Client.send(new PutObjectCommand({
        Bucket: bucketName,
        Key: key,
        Body: fs.createReadStream(filePath)
    }));
    console.log(`Uploaded ${key}`);
}

async function deleteFile(filePath) {
    const key = getS3Key(filePath);
    await s3Client.send(new DeleteObjectCommand({ Bucket: bucketName, Key: key }));
    console.log(`Deleted ${key}`);
}

async function getS3Files() {
    const prefix = `${projectId}/`;
    const keys = [];
    let continuationToken;

    do {
        const response = await s3Client.send(new ListObjectsV2Command({
            Bucket: bucketName,
            Prefix: prefix,
            ContinuationToken: continuationToken
        }));

        keys.push(...(response.Contents || [])
            .map(object => object.Key)
            .filter(key => key && key !== prefix && !key.endsWith('/') && !ignoredPaths.test(key.slice(prefix.length))));
        continuationToken = response.IsTruncated ? response.NextContinuationToken : undefined;
    } while (continuationToken);

    return keys;
}

async function downloadFile(key) {
    const prefix = `${projectId}/`;
    const relativePath = key.slice(prefix.length);
    const rootPath = path.resolve(localDirectory);
    const filePath = path.resolve(rootPath, relativePath.split('/').join(path.sep));

    if (!filePath.startsWith(`${rootPath}${path.sep}`) || isIgnored(filePath)) {
        throw new Error(`Refusing to download invalid or ignored S3 key: ${key}`);
    }

    const response = await s3Client.send(new GetObjectCommand({ Bucket: bucketName, Key: key }));
    if (!response.Body) throw new Error(`S3 object has no body: ${key}`);

    await fs.promises.mkdir(path.dirname(filePath), { recursive: true });
    await pipeline(response.Body, fs.createWriteStream(filePath));
    console.log(`Downloaded ${key}`);
}

async function syncInitialState() {
    const s3Files = await getS3Files();

    if (s3Files.length > 0) {
        console.log(`Restoring ${s3Files.length} files for project ${projectId} from S3`);
        for (const key of s3Files) await downloadFile(key);
        return;
    }

    const localFiles = await getLocalFiles(localDirectory);
    console.log(`No S3 files found for project ${projectId}; uploading ${localFiles.length} local files`);
    for (const filePath of localFiles) await uploadFile(filePath);
}

await syncInitialState();

chokidar.watch(localDirectory, {
    ignoreInitial: true,
    ignored: ignoredPaths,
    awaitWriteFinish: { stabilityThreshold: 500, pollInterval: 100 }
})
    .on('add', filePath => uploadFile(filePath).catch(console.error))
    .on('change', filePath => uploadFile(filePath).catch(console.error))
    .on('unlink', filePath => deleteFile(filePath).catch(console.error))
    .on('error', error => console.error('File watcher error:', error));