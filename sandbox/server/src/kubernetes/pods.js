import { k8sCoreVApi } from "./config.js";

export async function createPod(sandboxId) {

    const podManifest = {
        metadata: {
            name: `sandbox-pod-${sandboxId}`,
            labels: {
                app: 'sandbox',
                sandboxId: sandboxId
            }
        },
        spec: {
            volumes: [{
                name: 'workspace-volume', 
                emptyDir: {}
            }],
            initContainers: [
                {
                    name: 'init-container',
                    image: 'template',
                    imagePullPolicy: 'IfNotPresent',
                    command: ['sh', '-c', 'cp -r /workspace/. /seed/'], // Changed 'commands' to 'command'
                    volumeMounts: [
                        {
                            name: 'workspace-volume',
                            mountPath: '/seed'
                        }
                    ]
                }
            ],

            containers: [
                {
                    image: 'template',
                    imagePullPolicy: "IfNotPresent",
                    name: "sandbox-container",
                    ports: [{ containerPort: 5173, name: 'http' }],
                    resources: {
                        limits: {
                            cpu: '500m',
                            memory: '1Gi'
                        },
                        requests: {
                            cpu: '250m',
                            memory: '500Mi'
                        }
                    }, 
                    volumeMounts: [
                        {
                            name: 'workspace-volume', 
                            mountPath: '/workspace'
                        }
                    ]
                },
                {
                    image: 'agent:latest',
                    imagePullPolicy: "Never",
                    name: "agent-container",
                    ports: [{ containerPort: 3000, name: 'http' }],
                    resources: {
                        limits: { cpu: '500m', memory: '1Gi' },
                        requests: { cpu: '250m', memory: '500Mi' } 
                    },
                    volumeMounts: [
                        {
                            name: 'workspace-volume', 
                            mountPath: '/workspace'
                        }
                    ]
                }
            ]
        }
    };

    const res = await k8sCoreVApi.createNamespacedPod({
        namespace: 'default',
        body: podManifest
    });

    return res;
}
