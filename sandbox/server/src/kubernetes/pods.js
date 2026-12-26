
import { k8sCoreVApi } from "./config.js";

export async function createPod(sandboxId) {
    const podManifest = {
        metadata: {
            name: `sandbox-pod-${sandboxId}`,
            labels: {
                app: "sandbox",
                sandboxId: sandboxId
            }
        },

        spec: {
            restartPolicy: "Always",

            volumes: [
                {
                    name: "workspace-volume",
                    emptyDir: {}
                }
            ],

            initContainers: [
                {
                    name: "init-container",
                    image: "template:latest",
                    imagePullPolicy: "IfNotPresent",

                    command: [
                        "sh",
                        "-c",
                        "cp -r /workspace/. /seed/"
                    ],

                    volumeMounts: [
                        {
                            name: "workspace-volume",
                            mountPath: "/seed"
                        }
                    ]
                }
            ],

            containers: [
                {
                    name: "sandbox-container",
                    image: "template:latest",
                    imagePullPolicy: "IfNotPresent",

                    ports: [
                        {
                            containerPort: 5173,
                            name: "http"
                        }
                    ],

                    resources: {
                        limits: {
                            cpu: "500m",
                            memory: "1Gi"
                        },
                        requests: {
                            cpu: "250m",
                            memory: "500Mi"
                        }
                    },

                    volumeMounts: [
                        {
                            name: "workspace-volume",
                            mountPath: "/workspace"
                        }
                    ]
                },

                {
                    name: "agent-container",
                    image: "agent:latest",
                    imagePullPolicy: "IfNotPresent",

                    ports: [
                        {
                            containerPort: 3000,
                            name: "agent-http"
                        }
                    ],

                    resources: {
                        limits: {
                            cpu: "500m",
                            memory: "1Gi"
                        },
                        requests: {
                            cpu: "250m",
                            memory: "500Mi"
                        }
                    },

                    volumeMounts: [
                        {
                            name: "workspace-volume",
                            mountPath: "/workspace"
                        }
                    ]
                }
            ]
        }
    };

    try {
        const res = await k8sCoreVApi.createNamespacedPod({
            namespace: "default",
            body: podManifest
        });

        console.log(`Sandbox Pod created: ${res.metadata.name}`);

        return res;
    } catch (error) {
        console.error(
            "Error creating sandbox Pod:",
            error.response?.body || error.message
        );

        throw error;
    }
}

export async function deletePod(sandboxId) {
    const response = await k8sCoreVApi.deleteNamespacedPod({
        namespace: 'default',
        name: `sandbox-pod-${sandboxId}`,
        gracePeriodSeconds: 0
    })

    return response
}