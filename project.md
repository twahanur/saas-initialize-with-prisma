Lead Management – Database Design (Conceptual)
Core Entity: Customer (Lead)
Customer is the central lead entity.
A lead is simply a customer with lead-related attributes.
Role
Stores personal + organizational lead data
Holds the current state of a lead
Acts as the parent for all lead-related activities
Key Lead Attributes
source → Where the lead came from
priority → LOW / NORMAL / HIGH
lead_status → Lifecycle stage (PENDING → CONVERTED / LOST)
Relationships
One Customer → Many LeadActivities
One Customer → Many LeadFollowUps
One Customer → Many LeadLostDetails
One Customer → One LeadAdditionalDetail (optional)
Lead Activity (Engagement Timeline)
Entity: LeadActivity (ContactLog)
Captures everything that happens with a lead.
Purpose
Build a chronological lead timeline
Support analytics and performance tracking
Enable automation triggers
Activity Types
CALL
EMAIL
WHATSAPP
NOTE
STATUS_CHANGE
FOLLOW_UP
Special Fields
old_status & new_status
Used only when activity type = STATUS_CHANGE
Relationships
Many LeadActivities → One Customer
Many LeadActivities → One User
📌 Design Note
This table acts like an event log for the lead lifecycle.

Lead Follow-Up (Action Scheduling)
Entity: LeadFollowUp
Manages future actions required for a lead.
Purpose
Ensure no lead is forgotten
Track follow-up effectiveness
Trigger automation on missed follow-ups
Follow-Up Status
PENDING
COMPLETED
MISSED
Relationships
Many LeadFollowUps → One Customer
Many LeadFollowUps → One User
📌 Design Note
A follow-up completion should generate a ContactLog entry.

Lead Lost Reason (Master Data)
Entity: LeadLostReason
Static, reusable reason catalog.
Id, title
Purpose
Standardize lost lead analysis
Enable reporting and dashboards
Examples
Price too high
No response
Competitor chosen
Not interested
Relationships
One LeadLostReason → Many LeadLostDetails

Lead Lost Detail (Loss Context)
Entity: LeadLostDetail
Stores why a specific lead was lost.
Id, customer_id, lost_reason_id  Int, note, created_by
Purpose
Connect a lost lead with a reason
Capture additional context
Relationships
Many LeadLostDetails → One Customer
Many LeadLostDetails → One LeadLostReason
📌 Design Note
Allows future extension to support multiple loss reasons per lead if needed.



PHASE 1: LEAD CAPTURE
Step 1.1 – Lead Arrives
Lead can come from:
Website form
Paid ads
Call center
Manual entry
Import
Business Logic
Duplicate Check
Match by phone/email
If duplicate:
Attach activity to existing lead
OR mark as “duplicate”
Validation
Phone/email format
Required fields
Priority Assignment
High if:
Enterprise source
Paid campaign
Manual override
DB Actions
INSERT INTO leads
status = pending
assigned_to = NULL

PHASE 2: PENDING LEADS MANAGEMENT ✅
Step 2.1 – Pending Leads Page
Shows:
All unassigned leads
Sorted by:
Priority
Age (lead aging)
Business Logic
SLA timer starts (e.g. 15 mins)
Countdown badge visible
Color coding:
Green < SLA
Yellow near SLA
Red = breached

Step 2.2 – Auto Escalation (If Idle)
If:
No assignment within SLA
Then:
Notify admin/team lead
Increase priority
Optional auto-assign

PHASE 3: LEAD DISTRIBUTION
Step 3.1 – Distribution Decision
System decides:
Manual OR Automatic?

Step 3.2 – Automatic Distribution Logic
Agent selection based on:
Online status
Department match
Working hours
Lead load limit
Round-robin fairness
Skill tag match (optional)
If no agent found:
Lead stays pending
Escalation triggered

Step 3.3 – Manual Distribution
Admin selects:
Agent
Priority
Note

DB Actions
UPDATE leads
assigned_to = agent_id
status = assigned

INSERT lead_assignments

PHASE 4: LEAD PROCESS PAGE ✅
Step 4.1 – Agent Opens Lead
System checks:
Agent owns lead?
Lead not locked?
Lead not converted/lost?

Step 4.2 – First Contact Attempt
Agent actions:
Call
WhatsApp
Email
Business Logic
Each attempt logged
Auto status change:
Attempted → Contacted
Contact attempt limit per day (optional)

Step 4.3 – No Response Logic
If:
X attempts made
No reply
Then:
Status → Follow-up
Follow-up scheduled automatically

PHASE 5: ADDITIONAL CUSTOMER DETAILS ✅
Step 5.1 – Qualification Phase
Agent fills:
Budget
Requirements
Timeline
Business details
Business Logic
Mandatory fields enforced before:
Negotiation
Conversion
Custom fields allowed per company

PHASE 6: FOLLOW-UPS & AUTOMATION
Step 6.1 – Follow-Up Scheduling
Agent sets:
Date/time
Channel
Note

Step 6.2 – Follow-Up Automation
System:
Sends reminder to agent
Changes status to follow_up
Highlights overdue follow-ups

Step 6.3 – Missed Follow-Up Logic
If:
Follow-up time passed
No action
Then:
Mark as missed
Notify supervisor
Possible reassignment

PHASE 7: LEAD RETRIEVAL & REASSIGNMENT 🔁
Step 7.1 – Retrieval Triggers
Lead can be retrieved if:
Agent inactive
Agent on leave
SLA breached
Admin override

Step 7.2 – Retrieval Action
System:
Removes assigned agent
Logs retrieval reason

Step 7.3 – Reassignment
Lead goes:
Back to pending OR
Auto/manual reassignment

PHASE 8: NEGOTIATION PHASE
Step 8.1 – Proposal Shared
Agent uploads/sends:
Quotation
Proposal
Offer
Business Logic
Proposal versioning
Status → Negotiation
Approval required? (optional)

PHASE 9: CONVERSION (WIN) 🏆
Step 9.1 – Conversion Trigger
Allowed only if:
Required details filled
At least one interaction logged

Step 9.2 – Conversion Process
System:
Locks lead
Creates customer record
Copies data
DB
leads.status = converted
INSERT customers

PHASE 10: LOST LEADS ❌
Step 10.1 – Mark Lost
Mandatory:
Lost reason
Optional note
Business Logic
Lost leads are read-only
Can be reopened by admin

PHASE 11: POST-CONVERSION / POST-LOSS
Converted Lead
Customer onboarding
Sales/order flow
Lost Lead
Retarget campaign
Analytics inclusion

PHASE 12: REPORTING & ANALYTICS 📊
Metrics
Lead aging
Conversion rate
Agent performance
SLA compliance
Source ROI

PHASE 13: SECURITY & PERMISSIONS 🔐
Roles
Admin → Full control
Team Lead → Assign/retrieve
Agent → Own leads only

PHASE 14: EDGE CASE HANDLING ⚠️
Duplicate lead re-open
Converted lead reassignment blocked
Lost lead revival
Agent deleted → reassign leads
Timezone handling

🧠 COMPLETE FLOW SUMMARY
Lead Capture
 ↓
Pending Leads
 ↓
Distribution
 ↓
Process Page
 ↓
Qualification
 ↓
Follow-Ups
 ↓
Negotiation
 ↓
Converted / Lost
 ↓
Reports & Automation





