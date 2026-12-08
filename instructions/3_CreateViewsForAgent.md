### Data Security
- create a SQL script "3_SetupSecurityAndView.sql"
- VS-code will show you Start button directly on top else run like we were running the commands previously.
- Once done, create a new connection now with Agent-Profile

```
* Profile Name: Cloud-Agent-FDE-RO
* Connection Group: Leave it on <Default>
* Input type: Select Parameters (Do not click "Load from Connection String", "Browse Azure", or "Browse Fabric")
* Server name*: localhost
* Port: 1433
* Trust server certificate: 🟩 Check this box / Turn it ON
* Authentication type*: SQL Login
* User name*: USR_FDE_RO
* Password*: AgentPassword2026!
* Save Password: 🟩 Check this box / Turn it ON
* Database name: Type master (or click "Select a database" and select master)
* Encrypt: Change this from Mandatory to Optional (or False)

```

- Connect and test below commands :

```
-- TEST 1: This SHOULD work perfectly (Access to clean view)
SELECT TOP 5 * FROM FDE_VIEWS.VW_ACTIVE_FLEET;

"
Result Set Batch 1 - Query 1
========================================

Timestamp            Latitude            Longitude            Current_Temperature_C  Cargo_Condition_Code  Risk_Classification  Delay_Probability   Port_Congestion_Level  Route_Risk_Index  
-------------------  ------------------  -------------------  ---------------------  --------------------  -------------------  ------------------  ---------------------  ------------------
2021-01-01 00:00:00  40.375568475194925  -77.0143177425258    0.5743997381982293     0.7772634707653782    Moderate Risk        0.8852912041825923  4.289159586885701      1.1821159890280728
2021-01-01 01:00:00  33.50781833905297   -117.03690240506452  -9.753493205204748     0.0918386174654374    High Risk            0.5441776470130406  7.018373320016879      9.61198830435769  
2021-01-01 02:00:00  30.020639789030906  -75.2692240366282    -6.49103398908089      0.2535294397309395    High Risk            0.8033220288420966  9.60506387662205       6.570431288350116 
2021-01-01 03:00:00  36.649222512758975  -70.19052930366378   -0.1512755267867191    0.8775764550699957    High Risk            0.0259774639417513  8.899616094494098      0.5489520412771786
2021-01-01 04:00:00  30.00127928439569   -70.01219476429307   2.429448025764298      0.262080872669413     High Risk            0.9911220669627984  0.0617602773394147     8.861442874133289 
(5 rows affected)

"

-- TEST 2: This SHOULD fail instantly (Access to raw legacy table is DENIED)
SELECT TOP 5 * FROM dbo.TBL_SC_FLEET_HIST_RAW;

"
9:19:28 PM
Started executing query at  Line 1
Msg 229, Level 14, State 5, Line 1
The SELECT permission was denied on the object 'TBL_SC_FLEET_HIST_RAW', database 'master', schema 'dbo'.
9:19:28 PM
Total execution time: 00:00:00.080

"

```

- Save Agent DB credentials in .env

