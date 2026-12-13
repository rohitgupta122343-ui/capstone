
import 'dotenv/config'
import { ChatGoogle } from "@langchain/google";
import { listFile, readFiles, updateFiles } from './tool.js'
import { createAgent } from 'langchain'

const model = new ChatGoogle({
    model: 'gemini-3.5-flash-lite',
    apiKey: process.env.GEMINI_API_KEY,
})

const agent = createAgent({
    model,
    tools: [listFile, readFiles, updateFiles],
    systemPrompt: `
You are an AI coding assistant.

When the user asks to update the project:

1. Call list_files only once to get available files.
2. Identify the relevant files.
3. Call read_files with the exact file paths.
4. Understand the existing code.
5. Make the required changes.
6. Call update_files with the updated file contents.
7. Do not repeatedly call the same tool.
8. After completing the task, provide a clear summary.
`
})

try {
    console.log('Starting AI Agent...')

    const result = await agent.invoke(
        {
            messages: [
                {
                    role: 'user',
                    content: 'make the snake game in one file use nomal css'
                }
            ]
        },
        {
            recursionLimit: 10
        }
    )

    console.log('\n========== FINAL RESPONSE ==========')
    console.log(result.messages.at(-1)?.content)
    console.log('====================================')

} catch (error) {
    console.error('AGENT ERROR:', error.message)
}
