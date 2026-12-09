### Start the project 

- Initialize the project

```
npm create vite@latest frontend -- --template react-ts
cd frontend
npm install
npm install tailwindcss @tailwindcss/vite react-markdown remark-gfm lucide-react
```
- Write the frontend logic

### Minor changes in the logic 

- changed top-k in agent tool (SOP compliance)
- Write a sql query to Add Token Columns to AgentAuditLog

```
ALTER TABLE FDE_VIEWS.AgentAuditLog
ADD InputTokens INT NULL,
    OutputTokens INT NULL,
    TotalTokens INT NULL;
GO
```
- Write backend logic to count tokens used and LLM calls
- Frontend Cleanup