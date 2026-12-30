
import axios from 'axios'
import { tool } from 'langchain'
import * as z from 'zod'


    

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
export const updateFiles = tool(
    async ({ files },config) => {
        try {
           

            if (!Array.isArray(files) || files.length === 0) {
                throw new Error('Please provide valid file updates')
            }

             const writer = config.writer

             writer("Updating files.."+files.map(f => f.file).join(",")+"\n")

            const response = await axios.patch(
                `http://sandbox-service-${config.context.projectId}:3000/update-file`,
                {
                    updates: files
                },
                axiosConfig
            )

            writer('Files updated successfully.\n')

            return JSON.stringify(response.data.results)

        } catch (error) {
            console.log('UPDATE ERROR:', error.message)
            console.log('ERROR CODE:', error.code)
            console.log('ERROR RESPONSE:', error.response?.data)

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
                    file: z.string().describe(
                        'Absolute or project-relative file path'
                    ),
                    content: z.string().describe(
                        'Complete new file content'
                    )
                })
            )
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
