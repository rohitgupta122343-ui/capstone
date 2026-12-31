
import axios from 'axios'
import { tool } from 'langchain'
import * as z from 'zod'
import { transformSync } from 'esbuild'
import { spawn } from 'child_process'
    

const axiosConfig = {
    timeout: 15000
}

// LIST FILES
export const listFile = tool(
    async ({},config) => {
        try {

            const writer = config.writer

            writer("Listing files in project directory...\n")
           
            const response = await axios.get(`http://sandbox-service-${config.context.projectId}:3000/list-files`,axiosConfig)

            writer("Files listed successfully."+ "Files: "+response.data.files.join(",")+"\n")

            return JSON.stringify(response.data.files)

        } catch (error) {
            console.log('LIST ERROR:', error.message)
            console.log('ERROR CODE:', error.code)
            console.log('ERROR RESPONSE:', error.response?.data)

            throw error
        }
    },
    {
        name: 'list_files',
        description:
            'List all files in the project directory. Use this tool to understand which files are available.',
        schema: z.object({})
    }
)

// READ FILES
export const readFiles = tool(
    async ({ files=[]},config) => {
        try {
            
            if (!Array.isArray(files) || files.length === 0) {
                throw new Error('Please provide a valid files array')
            }

             const writer = config.writer

             writer('Reading files...'+ files.join(",")+"\n")

            const response = await axios.get(
                `http://sandbox-service-${config.context.projectId}:3000/read-files`,
                {
                    ...axiosConfig,
                    params: {
                        files: files.join(',')
                    }
                }
            )

            writer("Files Read successfully.\n")

            return JSON.stringify(response.data.files)

        } catch (error) {
            console.log('READ ERROR:', error.message)
            console.log('ERROR CODE:', error.code)
            console.log('ERROR RESPONSE:', error.response?.data)

            throw error
        }
    },
    {
        name: 'read_files',
        description:
            'Read the contents of specified files. Use files returned by list_files.',
        schema: z.object({
            files: z.array(
                z.string().describe(
                    'File paths returned by list_files'
                )
            )
        })
    }
)

// UPDATE FILES

// UPDATE FILES
async function validate(files, baseUrl) {
    const res = await axios.get(`${baseUrl}/read-files`, {
        ...axiosConfig, params: { files: 'package.json' }
    })
    const pkg = JSON.parse(Object.values(res.data.files[0])[0])
    const installed = { ...pkg.dependencies, ...pkg.devDependencies }
    const errors = []

    for (const { file, content } of files) {
        if (!/\.(js|jsx)$/.test(file)) continue

        try {
            transformSync(content, { loader: 'jsx' })
        } catch (e) {
            errors.push(`${file}: ${e.message}`)
            continue
        }

        const imports = content.matchAll(/^\s*(?:import|export)\s(?:[^'";]*?from\s*)?['"]([^'"]+)['"]/gm)
        for (const [, path] of imports) {
            if (/^(\.|\/|node:|virtual:)/.test(path)) continue
            const name = path.split('/').slice(0, path.startsWith('@') ? 2 : 1).join('/')
            if (!installed[name]) errors.push(`${file}: "${name}" not installed, call install_packages first`)
        }
    }
    return errors
}

export const updateFiles = tool(
    async ({ files }, config) => {
        const writer = config.writer // sabse pehle
        const baseUrl = `http://sandbox-service-${config.context.projectId}:3000`

        try {
            const errors = await validate(files, baseUrl)
            if (errors.length) {
                writer?.('Validation failed, files not saved.\n')
                return `Not saved. Fix and resend all files:\n${errors.join('\n')}`
            }

            writer?.('Updating files..' + files.map(f => f.file).join(',') + '\n')

            const response = await axios.patch(
                `${baseUrl}/update-file`,
                { updates: files },
                axiosConfig
            )

            const failed = response.data.results.filter(r =>
                Object.values(r)[0].startsWith('Error')
            )

            writer?.(failed.length
                ? 'Some files failed to update.\n'
                : 'Files updated successfully.\n')

            return JSON.stringify(response.data.results)
        } catch (error) {
            console.log('UPDATE ERROR:', error.message, error.code, error.response?.data)
            throw error
        }
    },
    {
        name: 'update_files',
        description:
            'Update existing files or create new files by providing their file path and new content.',
        schema: z.object({
            files: z.array(
                z.object({
                    file: z.string().describe('Project-relative file path, e.g. src/App.jsx'),
                    content: z.string().describe('Complete new file content')
                })
            ).min(1)
        })
    }
)

export const deleteFiles = tool(
    async ({ files }, config) => {
        try {
            config.writer?.("Deleting files.." + files.join(",") + "\n")

            const response = await axios.delete(
                `http://sandbox-service-${config.context.projectId}:3000/delete-file`,
                { ...axiosConfig, data: { files } }
            )

            config.writer?.('Delete request finished.\n')
            return JSON.stringify(response.data.results)
        } catch (error) {
            console.log('DELETE ERROR:', error.message, error.response?.data)
            throw error
        }
    },
    {
        name: 'delete_files',
        description: 'Delete files that are no longer needed in the project.',
        schema: z.object({
            files: z.array(z.string()).min(1).describe('File paths to delete')
        })
    }
)


export const installPackages = tool(
    async ({ packages }, config) => {
        config.writer?.('Installing packages..' + packages.join(',') + '\n')

        // har 10s mein update, taaki stream idle na rahe
        const ping = setInterval(() => config.writer?.('Still installing...\n'), 10000)

        try {
            await axios.post(
                `http://sandbox-service-${config.context.projectId}:3000/install-packages`,
                { packages },
                { timeout: 130000 } // npm install 15s se zyada le sakta hai
            )

            config.writer?.('Packages installed.\n')
            return `Installed: ${packages.join(', ')}`
        } catch (error) {
            const reason = error.response?.data?.stderr || error.response?.data?.error || error.message
            console.log('INSTALL ERROR:', reason)
            config.writer?.('Package install failed.\n')
            return `Install failed: ${reason}`
        } finally {
            clearInterval(ping)
        }
    },
    {
        name: 'install_packages',
        description: 'Install npm packages in the user project. Call this before importing a package that is not in package.json.',
        schema: z.object({
            packages: z.array(z.string()).min(1).describe('npm package names, e.g. lucide-react')
        })
    }
)
