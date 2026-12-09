import { k8sCoreVApi } from "./config.js";

export const createService = async(sandboxId)=>{

    const serviceManifest = {
        metadata:{
            name:`sandbox-service-${sandboxId}`,
            labels:{
                app:'sandbox',
                sandboxId: sandboxId
            }
        },
        spec:{
            selector:{
                app: 'sandbox',
                sandboxId: sandboxId
            },
            ports:[
                {
                    name:'http',
                    port:80,
                    targetPort: 5173,
                    protocol:'TCP'
                }
            ],
            type: "ClusterIP"
        }
    }

    const res = await k8sCoreVApi.createNamespacedService({
        namespace: 'default',
        body: serviceManifest
    })

    return res
}