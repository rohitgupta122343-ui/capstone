
import { k8sCoreVApi } from "./config.js";

export async function createPod(sandboxId){

    const podManifest = {
        metadata:{
            name:`sandbox-pod-${sandboxId}`,
            labels:{
                app: 'sandbox',
                sandboxId: sandboxId
            }
        
    },
    spec: {
        containers:[
            {
                image: 'template',
                imagePullPolicy: "IfNotPresent",
                name:"sandbox-container",
                ports: [{containerPort:5173,name:'http'} ],
                resources:{
                    limits:{
                        cpu:'500m',
                        memory:'1Gi'
                    },
                    requests:{
                        cpu:'250m',
                        memory:'500Mi'
                    }
                }
            }

        ]
    }
}
    
    const res = await k8sCoreVApi.createNamespacedPod({
        namespace: 'default',
        body: podManifest 
    })

    return res

}