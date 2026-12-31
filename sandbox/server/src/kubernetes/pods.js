
import { k8sCoreVApi } from "./config.js";

export async function createPod(sandboxId, projectId) {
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
                    image: "904325153554.dkr.ecr.ap-southeast-2.amazonaws.com/template:v1",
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
                    image: "904325153554.dkr.ecr.ap-southeast-2.amazonaws.com/template:v1",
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
                            cpu: "100m",
                            memory: "256Mi"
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
                    image: "904325153554.dkr.ecr.ap-southeast-2.amazonaws.com/agent:v8",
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
                            cpu: "100m",
                            memory: "256Mi"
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
                    name: "sync-container",
                    image: "904325153554.dkr.ecr.ap-southeast-2.amazonaws.com/sync-agent:v1",
                    imagePullPolicy: "IfNotPresent",

                    resources:{
                        limits: { cpu:"500m", memory:"1Gi"},
                        requests:{ cpu:"50m",memory:"128Mi"}
                    },

                    env: [
                        { name: "PROJECT_ID", value: projectId },
                        {
                            name: "AWS_REGION",
                            valueFrom: { secretKeyRef: { name: "aws", key: "AWS_REGION" } }
                        },
                        {
                            name: "AWS_ACCESS_KEY_ID",
                            valueFrom: { secretKeyRef: { name: "aws", key: "AWS_ACCESS_KEY_ID" } }
                        },
                        {
                            name: "AWS_SECRET_ACCESS_KEY",
                            valueFrom: { secretKeyRef: { name: "aws", key: "AWS_SECRET_ACCESS_KEY" } }
                        } 
                    ],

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