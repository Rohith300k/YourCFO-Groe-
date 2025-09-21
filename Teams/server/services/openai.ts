import OpenAI from "openai";

// the newest OpenAI model is "gpt-4o" which was released May 13, 2024. do not change this unless explicitly requested by the user
const openai = new OpenAI({ 
  apiKey: process.env.OPENAI_API_KEY || process.env.OPENAI_API_KEY_ENV_VAR || "default_key"
});

export interface ParsedTasks {
  tasks: Array<{
    title: string;
    description?: string;
    estimatedHours?: number;
  }>;
}

export interface TimeReport {
  taskUpdates: Array<{
    taskTitle: string;
    status: 'pending' | 'in_progress' | 'completed';
    hoursSpent: number;
  }>;
  additionalActivities?: string;
  totalHours: number;
}

export async function parseTasksFromMessage(message: string): Promise<ParsedTasks> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are an AI assistant that extracts task information from employee messages. 
          Parse the message and extract individual tasks with their titles and any mentioned details.
          Respond with JSON in this format: 
          { "tasks": [{ "title": "task name", "description": "optional description", "estimatedHours": number }] }`
        },
        {
          role: "user",
          content: message
        }
      ],
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(response.choices[0].message.content || '{"tasks":[]}');
    return result as ParsedTasks;
  } catch (error) {
    console.error('Error parsing tasks:', error);
    return { tasks: [] };
  }
}

export async function parseTimeReportFromMessage(message: string, existingTasks: string[]): Promise<TimeReport> {
  try {
    const response = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: `You are an AI assistant that extracts time tracking information from employee messages.
          The employee has these existing tasks: ${existingTasks.join(', ')}
          
          Parse their message to understand:
          1. How many hours they spent on each task
          2. The status of each task (pending, in_progress, completed)
          3. Any additional activities they mention
          4. Total hours worked
          
          Respond with JSON in this format:
          {
            "taskUpdates": [{"taskTitle": "matching task name", "status": "completed", "hoursSpent": 3}],
            "additionalActivities": "optional description of other work",
            "totalHours": 8
          }`
        },
        {
          role: "user",
          content: message
        }
      ],
      response_format: { type: "json_object" },
    });

    const result = JSON.parse(response.choices[0].message.content || '{"taskUpdates":[],"totalHours":0}');
    return result as TimeReport;
  } catch (error) {
    console.error('Error parsing time report:', error);
    return { taskUpdates: [], totalHours: 0 };
  }
}

