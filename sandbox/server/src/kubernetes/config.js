import * as k8sApi from '@kubernetes/client-node'

const kc = new k8sApi.KubeConfig()
kc.loadFromDefault()

export const k8sCoreVApi = kc.makeApiClient(k8sApi.CoreV1Api)