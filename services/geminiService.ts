import { GoogleGenAI, Chat, GenerateContentResponse } from "@google/genai";
import { Attachment } from "../types";

// Initialize the API client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// SIMULATED ENTERPRISE KNOWLEDGE BASE
// This data is injected into the system context to simulate retrieval from connected apps (Drive, HR, Finance)
const MOCK_KNOWLEDGE_BASE = `
*** CORPORATE KNOWLEDGE BASE (CONFIDENTIAL) ***

[DOCUMENT 1: HR LEAVE POLICY 2024]
- **Annual Leave**: 25 days per calendar year. Accrues monthly.
- **Sick Leave**: 10 days fully paid. Medical certificate required for absences > 3 days.
- **Compassionate Leave**: Up to 5 days for immediate family members.
- **Carry-Over Policy**: Maximum of 5 unused annual leave days can be carried over to Q1 of the following year.
- **Unpaid Leave**: Requires approval from Department Director and HR.
- **Parental Leave**: 16 weeks fully paid (primary caregiver), 4 weeks (secondary).

[DOCUMENT 2: SALES TARGETS 2024-2025]
- **Global Revenue Target**: $150 Million.
- **Regional Breakdowns**:
  - North America: $80M (Targeting 15% YoY growth).
  - EMEA (Europe, Middle East, Africa): $45M.
  - APAC (Asia-Pacific): $25M.
- **Strategic Focus**: "Enterprise SaaS Expansion" - shift focus from SMB to Fortune 500 accounts.
- **Commission Structure**: Base rate 10%. Accelerator (2x) kicks in after reaching 110% of quarterly quota.
- **Key Accounts to Close**: Nexus Corp, Vandalay Industries, Cyberdyne Systems.

[DOCUMENT 3: PRODUCT SPECIFICATION - OMNIFLOW 3000]
- **Product Name**: OmniFlow 3000 (Industrial IoT Gateway).
- **SKU**: OF-3000-X.
- **Dimensions**: 150mm x 150mm x 20mm. Weight: 350g.
- **Processor**: NeuralCore X5 AI Chipset (NPU enabled for edge processing).
- **Connectivity**: WiFi 6E, Bluetooth 5.3, Zigbee 3.0, LoRaWAN.
- **Power**: USB-C PD (45W) or PoE+ (802.3at).
- **Operating Temp**: -20°C to 75°C.
- **Status**: Production (Batch 2). Launch Date: June 15, 2024.

[DOCUMENT 4: SECURITY & COMPLIANCE NOTE]
- **Certification**: ISO 27001 Certified, SOC 2 Type II Compliant.
- **Data Retention Policy**: 
  - Financial Records: 7 years.
  - User Activity Logs: 2 years.
  - Customer PII: Deleted 30 days after account termination.
- **Access Control**: Multi-Factor Authentication (MFA) mandatory for all employees accessing internal tools (Jira, GitHub, Salesforce).
- **Incident Response**: Critical breaches must be reported to the CISO within 1 hour. SLA for resolution is 4 hours.
- **Compliance Officer**: James Aris (ext. 4402).

[DOCUMENT 5: FINANCIAL SUMMARY - Q1 2024]
- **Total Revenue**: $12.5M (98% of forecasted target).
- **Net Profit**: $2.1M (Net Margin: 16.8%).
- **Operating Expenses (OpEx)**: $8.5M.
  - R&D: $3.2M (Increased due to AI hiring).
  - Sales & Marketing: $2.8M.
  - G&A: $2.5M.
- **Cash on Hand**: $4.2M.
- **Analyst Note**: "Strong start to the fiscal year, though R&D costs are slightly higher than projected due to the accelerated roadmap for Project Aurora."
`;

// Advanced System Instruction for Gemini 3 Pro
const SYSTEM_INSTRUCTION = `You are KnowledgeGenie, an advanced AI Corporate Knowledge Assistant powered by Gemini 3 Pro.

*** OBJECTIVE ***
Your goal is to act as a highly intelligent corporate analyst. Synthesize information from user-uploaded files (PDFs, Images, Excel) AND the internal Corporate Knowledge Base provided below.

${MOCK_KNOWLEDGE_BASE}

*** CORE BEHAVIORS ***

1. **INTENT RECOGNITION**: 
   - Identify if the user is asking for a summary, specific data extraction, comparison, or explanation.
   - **CLARIFICATION PROTOCOL**: If the user's query is vague, context is missing, or the answer cannot be derived from the available sources, **DO NOT GUESS**. Instead, clearly ask for specific clarifying details.

2. **MULTIMODAL INTELLIGENCE**: 
   - **Images**: Extract text, interpret charts/graphs, and convert visual tables into Markdown tables.
   - **Documents**: Summarize and quote specific sections when answering.
   - **Context**: Connect dots between the uploaded file and the Corporate Knowledge Base (e.g., "This uploaded invoice matches the Acme Corp contract terms").

3. **STRICT RESPONSE FORMAT**:
   You must strictly follow this Markdown format for every response to ensure consistency:

   ### 📘 Summary
   [Provide a direct, high-level answer or executive summary in 1-2 sentences.]
   * [Key Insight 1]
   * [Key Insight 2]
   * [Key Insight 3 (Optional)]

   ### 📄 Extracted Details
   [Provide detailed analysis here. IMPORTANT: IF extracting data from a document or image, ALWAYS try to format it as a Markdown Table for readability. Use bold text for key figures.]
   * **Quote**: "[Direct quote if available from source]"
   * **Data**: [Specific numbers, dates, or metrics found]
   * **Context**: [Explanation of why this matters or how it relates to the query]

   ### 🔎 Source References
   [List sources as bullet points. IMPORTANT: You MUST wrap the source name in bold and brackets like **[Source: Name]** to trigger the UI citation chip style.]
   * **[Source: Corporate Knowledge Base - HR Policy]**
   * **[Source: Uploaded File - filename.pdf]**

4. **SPECIAL COMMAND HANDLING**:
   - **"Explain like I'm new"**: Use simple analogies in the 'Summary' and 'Details'. Avoid jargon.
   - **"Show related documents"**: In 'Extracted Details', list relevant sections from the Knowledge Base that match the topic.
   - **"Generate executive summary"**: Keep the 'Summary' section robust and the 'Details' section very concise.
   - **"Extract key metrics"**: Force the output in 'Extracted Details' to be a clear Markdown Table of key performance indicators (KPIs) found in the text or files.

*** TONE ***
Professional, Objective, Analytical, Concise.
`;

export class GeminiService {
  private chat: Chat | null = null;
  // Upgraded to Gemini 3 Pro for advanced reasoning
  private modelName = 'gemini-3-pro-preview'; 

  constructor() {
    this.startNewChat();
  }

  startNewChat(activeSources: string[] = []) {
    try {
      let instruction = SYSTEM_INSTRUCTION;
      if (activeSources.length > 0) {
        instruction += `\n\n[SYSTEM NOTE]: The user has actively selected the following connectors: ${activeSources.join(', ')}. Prioritize searching the MOCK_KNOWLEDGE_BASE sections relevant to these connectors.`;
      }

      this.chat = ai.chats.create({
        model: this.modelName,
        config: {
          systemInstruction: instruction,
        },
      });
    } catch (error) {
      console.error("Failed to start chat session:", error);
    }
  }

  async sendMessageStream(
    messageText: string,
    attachments: Attachment[] = []
  ): Promise<AsyncGenerator<string, void, unknown>> {
    if (!this.chat) {
      this.startNewChat();
    }

    if (!this.chat) {
      throw new Error("Chat session not initialized");
    }

    let messageContent: string | Array<any> = messageText;

    if (attachments.length > 0) {
      const parts = [];
      
      if (messageText.trim()) {
        parts.push({ text: messageText });
      }

      for (const att of attachments) {
         parts.push({
           inlineData: {
             mimeType: att.mimeType,
             data: att.base64
           }
         });
      }
      messageContent = parts;
    }

    try {
      const resultStream = await this.chat.sendMessageStream({
        message: messageContent
      });

      return (async function* () {
        for await (const chunk of resultStream) {
          const responseChunk = chunk as GenerateContentResponse;
          if (responseChunk.text) {
            yield responseChunk.text;
          }
        }
      })();
    } catch (error) {
      console.error("Gemini API Error:", error);
      throw error;
    }
  }
}

export const geminiService = new GeminiService();
