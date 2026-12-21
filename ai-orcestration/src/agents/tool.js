
import axios from 'axios'
import { tool } from 'langchain'
import * as z from 'zod'

const BASE_URL =
    'http://sandbox-service-01a298d4-845d-7719-a076-5942b163821a:3000'

const axiosConfig = {
    timeout: 15000
}

// LIST FILES
export const listFile = tool(
    async () => {
        try {
            console.log('========')
            console.log('Using list tool')
            console.log('========')

            const response = await axios.get(
                `${BASE_URL}/list-files`,
                axiosConfig
            )

            console.log('Files:', response.data.files)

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
    async ({ files }) => {
        try {
            console.log('========')
            console.log('Using read tool')
            console.log('========')

            if (!Array.isArray(files) || files.length === 0) {
                throw new Error('Please provide a valid files array')
            }

            const response = await axios.get(
                `${BASE_URL}/read-files`,
                {
                    ...axiosConfig,
                    params: {
                        files: files.join(',')
                    }
                }
            )

            console.log('Read result:', response.data)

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
    async ({ files }) => {
        try {
            console.log('========')
            console.log('Using update tool')
            console.log('========')

            if (!Array.isArray(files) || files.length === 0) {
                throw new Error('Please provide valid file updates')
            }

            const response = await axios.patch(
                `${BASE_URL}/update-file`,
                {
                    updates: files
                },
                axiosConfig
            )

            console.log('Update result:', response.data)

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
