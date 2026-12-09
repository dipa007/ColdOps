### Backend

- Define the Agent Tools 
- Write Orchestrator logic
- Setup Audit logic , and Agent Audit Log views

- Run from cloud-legacy-mssql

```
-- 1. Create the Audit Log table matching audit.py
CREATE TABLE FDE_VIEWS.AgentAuditLog (
    LogID INT IDENTITY(1,1) PRIMARY KEY,
    Timestamp DATETIME2 DEFAULT SYSUTCDATETIME(),
    SessionID NVARCHAR(100) NOT NULL,
    NodeExecuted NVARCHAR(100) NOT NULL,
    ToolName NVARCHAR(100) NOT NULL,
    Content NVARCHAR(MAX) NULL
);
GO

-- 2. Grant append-only INSERT permission to the agent user (no SELECT/UPDATE/DELETE)
GRANT INSERT ON FDE_VIEWS.AgentAuditLog TO USR_FDE_RO;
GO

```
- Wrote the full backend logic
- tested in Swagger UI
