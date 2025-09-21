# Employee Time Tracking & WhatsApp Bot System

## Overview

This is a simplified WhatsApp bot system for collecting employee task data daily. The system sends automated WhatsApp messages to all employees at scheduled times (9 AM for task planning, 6 PM for check-ins) and uses AI to parse their natural language responses into structured task and time data.

The application focuses exclusively on Telegram messaging for cost-effectiveness and simplicity, as employees can easily adapt to the WhatsApp-like interface. The AI (OpenAI GPT-4o) automatically extracts task information and time reports from employee responses.

## Recent Changes (September 2025)

### Department-Wise Todo Management System - COMPLETED ✅
Successfully implemented a comprehensive administrative system for managing department-specific task templates with full estimated hours precedence logic:

**Core Features:**
- **Admin Interface**: New "Department Todos" tab in admin panel with department filtering, full CRUD operations
- **Task Linking**: Bulk operation allowing admins to link existing tasks to todo templates
- **Retrospective Effects**: Renaming todos and updating estimated hours instantly updates linked task displays across the entire application
- **Estimated Hours Precedence**: Todo estimated hours take priority over task estimated hours when linked, providing consistent time estimates
- **Backward Compatibility**: Existing tasks continue to work without modification

**Technical Implementation:**
- **Database Schema**: Added todos table with department organization and optional todoId foreign key in tasks table
- **API Endpoints**: Secure admin-protected routes for todo management and task linking operations
- **UI Integration**: TaskWithTodo type enables seamless display logic showing todo.name || task.title pattern
- **Cross-Application Updates**: Tasks page, time entries, favorites, and reports all reflect todo name changes
- **Estimated Hours Precedence**: Centralized helper functions implement `todo.estimatedHours ?? task.estimatedHours ?? 0` logic for consistent time estimates across all displays

**Security Fixes:**
- **Authentication Bug**: Resolved critical issue where admin users couldn't access /api/tasks for linking operations
- **Hardcoded Bypasses**: Removed security vulnerabilities involving hardcoded phone number admin checks
- **Role-Based Access**: Implemented proper authentication using req.user?.role === 'admin' pattern

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for client-side routing
- **State Management**: TanStack Query for server state management
- **UI Framework**: Radix UI components with shadcn/ui styling system
- **Styling**: Tailwind CSS with custom CSS variables for theming
- **Build Tool**: Vite for development and production builds

### Backend Architecture
- **Runtime**: Node.js with Express.js REST API
- **Database ORM**: Drizzle ORM with PostgreSQL dialect
- **Session Management**: Connect-pg-simple for PostgreSQL session storage
- **API Structure**: RESTful endpoints organized in `/api` routes
- **Development Mode**: TSX for TypeScript execution in development
- **Production Build**: ESBuild for server bundle compilation

### Database Design
The PostgreSQL schema includes six main entities:
- **Employees**: Core user data with phone numbers for WhatsApp integration
- **Tasks**: Individual work items assigned to employees with status tracking, now with optional linkage to department todos for standardized names and estimated hours
- **Todos**: Department-wide canonical task templates for standardized task management and retrospective renaming
- **Time Entries**: Detailed logging of hours spent on tasks or general work
- **Bot Conversations**: Complete message history for WhatsApp interactions
- **Daily Reports**: Aggregated daily summaries of employee productivity
- **Favorites**: Employee bookmarks for quick access to frequently used tasks

All tables use UUID primary keys and include proper foreign key relationships with timestamps for audit trails. The todos-tasks relationship enables retrospective name changes across the entire application without rewriting historical data.

### AI Integration
- **OpenAI GPT-4o**: Used for natural language processing of employee messages
- **Task Parsing**: Extracts structured task data from free-form text messages
- **Time Report Processing**: Converts conversational time logs into structured data
- **Bot Response Generation**: Creates contextual replies for employee interactions

### Telegram Integration
- **Telegram Bot API**: Handles bidirectional messaging completely free
- **Webhook Processing**: Receives and processes incoming messages from employees
- **Bulk Messaging**: Supports sending messages to multiple employees simultaneously
- **Message History**: Complete conversation tracking for audit and context

### Scheduling System
- **Node-cron**: Automated task reminders and check-ins
- **Morning Reminders**: Daily 9 AM task planning messages to active employees
- **Evening Check-ins**: Daily 6 PM time logging reminders
- **Configurable Scheduling**: Easy modification of reminder timing and content

## External Dependencies

### Core Services
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **Telegram Bot API**: Free messaging capabilities with WhatsApp-like interface
- **OpenAI**: GPT-4o model for natural language processing and response generation

### Development & Deployment
- **Replit**: Development environment with integrated deployment
- **Vite**: Frontend build tool with HMR and development server
- **ESBuild**: Production server bundling for optimal performance

### UI & Styling
- **Radix UI**: Headless component library for accessibility
- **Tailwind CSS**: Utility-first CSS framework
- **Lucide Icons**: Comprehensive icon library
- **Google Fonts**: Inter and other professional fonts

### Utilities & Libraries
- **Zod**: Schema validation for type-safe data processing
- **Date-fns**: Date manipulation and formatting
- **Class Variance Authority**: Component variant management
- **React Hook Form**: Form state management with validation