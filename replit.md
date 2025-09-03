# Overview

This is a comprehensive Telegram Bot Management Platform built as a full-stack web application. The system allows users to create, configure, and manage multiple Telegram bots through a modern web interface. It provides features for bot configuration, message handling, inline keyboard creation, webhook management, API integrations, and real-time logging. The application is designed to simplify the complexity of managing Telegram bots by providing an intuitive dashboard with automated bot token validation and comprehensive monitoring capabilities.

# User Preferences

Preferred communication style: Simple, everyday language.

# System Architecture

## Frontend Architecture
The client-side application is built with React and TypeScript, utilizing a modern component-based architecture. The UI is constructed using shadcn/ui components with Radix UI primitives, providing a consistent and accessible design system. The application uses Wouter for lightweight client-side routing and TanStack React Query for efficient server state management and caching. The styling is implemented with Tailwind CSS using a custom design system with CSS variables for theming support.

## Backend Architecture
The server is built with Express.js and TypeScript, following RESTful API principles. The application uses an in-memory storage pattern with a clean interface abstraction (IStorage) that can be easily replaced with a database implementation. The server includes comprehensive request/response logging, error handling middleware, and development-optimized Vite integration for hot module replacement during development.

## Database Architecture
The application uses Drizzle ORM with PostgreSQL for data persistence. The schema defines six main entities: bots, keyboards, messages, webhooks, apis, and logs, with proper foreign key relationships. The database configuration supports both development and production environments through environment variables, with migrations managed through Drizzle Kit.

## Component Structure
The frontend follows a modular component architecture with shared UI components, page-specific components, and custom hooks. The application implements a sidebar navigation pattern with collapsible functionality, header components with contextual actions, and comprehensive form handling for entity management. All components are built with TypeScript for type safety and include proper accessibility considerations.

## API Integration
The system integrates with the Telegram Bot API for bot validation and webhook management. It includes a custom TelegramBot class that handles API communication, bot information retrieval, and webhook configuration. The application supports real-time bot status monitoring and provides comprehensive error handling for API failures.

## State Management
Client-side state is managed through React Query for server state and React hooks for local component state. The application implements optimistic updates, automatic refetching, and intelligent caching strategies. Forms use controlled components with proper validation and error handling.

# External Dependencies

## Frontend Dependencies
- **React 18**: Core frontend framework with modern hooks and concurrent features
- **Wouter**: Lightweight client-side routing library
- **TanStack React Query**: Server state management and caching
- **shadcn/ui + Radix UI**: Complete UI component library with accessibility features
- **Tailwind CSS**: Utility-first CSS framework with custom design system
- **React Hook Form + Zod**: Form handling with schema validation
- **Lucide React**: Consistent icon library

## Backend Dependencies
- **Express.js**: Web application framework for Node.js
- **Drizzle ORM**: Type-safe database ORM with PostgreSQL support
- **Neon Database**: Serverless PostgreSQL database provider
- **Zod**: Runtime type validation and schema parsing
- **tsx**: TypeScript execution environment for development

## Development Dependencies
- **Vite**: Fast build tool and development server
- **TypeScript**: Static type checking and enhanced developer experience
- **ESBuild**: Fast JavaScript/TypeScript bundler for production builds
- **PostCSS + Autoprefixer**: CSS processing and vendor prefixing

## Database & Hosting
- **PostgreSQL**: Primary database with full ACID compliance
- **Neon Database**: Serverless PostgreSQL hosting with connection pooling
- **Drizzle Kit**: Database migration and schema management tools

## Third-party APIs
- **Telegram Bot API**: Official Telegram API for bot management and communication
- **Custom webhook endpoints**: Support for external webhook integrations and API callbacks