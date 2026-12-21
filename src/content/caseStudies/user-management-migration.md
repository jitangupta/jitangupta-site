---
title: 'User Management Migration'
pageTitle: 'How We Future-Proofed User Management with a Custom ASP.NET Identity Build'
seoTitle: "User Management Migration: Membership to ASP.NET Identity"
summary: 'We migrated a multi-tenant User Management System from deprecated Microsoft Membership to a custom-built version of ASP.NET Identity, hosted on Azure App Service. This change cut technical debt and enabled 24/7 auto-scaling. It was done with a planned rollback path, no forced password resets, and no data lost.'
description: 'Case study: Learn how we eliminated technical debt by migrating a legacy User Management System to a custom-built version of ASP.NET Identity, with fallback mechanisms ensuring business continuity.'
seoDescription: "ASP.NET Identity migration with no forced password resets: see how a multi-tenant system moved off Membership to a custom build with a rollback path."
pubDate: '1 Apr 2025'
heroImage: '/case-study/User Management Case Study.jpg'
articleTag: 'Software Migration'
previousArticle: ''
nextArticle: 'university-credit-system-migration'
serviceUsed: 'Refactoring & Rebuilding Strategy'
testimonial: 'As part of our modernization efforts, Jitan led the assessment and execution of our User Management System migration to Azure App Services. His structured approach (proof of concept, risk assessment, fallback mechanisms) ensured a smooth transition with minimal disruption. Thanks to this migration, we improved scalability, reduced technical debt, and aligned our system with cloud best practices.'
testimonialAuthor: 'R██████ ███████'
testimonialAuthorTitle: 'Senior Director of Engineering'
testimonialAuthorCompany: '████████████'
testimonialAuthorImage: '/case-study/testimonials/case-study-profile.jpg'
stats:
  - percentage: "100%"
    description: "Eliminated dependency on the outdated Microsoft Membership framework, ensuring future-proof authentication"
  - percentage: "0"
    description: "Forced password resets for users during the migration"
  - percentage: "24/7"
    description: "Flexible architecture supporting future growth"
draft: false
fitCheck: true
fitFacts: "Moved a multi-tenant user management system off the unsupported ASP.NET Membership framework to a custom-built version of ASP.NET Identity on .NET Core, which avoided forced password resets. Hosted on Azure App Service; it does not use Microsoft Entra ID for sign-in. Built with a central SSO-ready login. Handles 50,000+ daily authentications. One post-deploy failure, caused by tenants with different username and email formats, was rolled back using a planned rollback path, traced through logs from every tenant, reproduced in lower environments, and redeployed cleanly. Also fixed a noisy-neighbor slowdown on IaaS, where one tenant's large role set made EF Core load full permission data at login, by loading only role names."
aiBridge: "Identity systems have zero margin for error. AI accelerates the boring parts, but a human must own the critical path."
---
## Seamless User Management Migration: Future-Proofing with Custom ASP.NET Identity
### Executive Summary
We successfully migrated a multi-tenant system with no forced password resets and no data lost, improving scalability and eliminating technical debt. The key benefits were:
- Eliminated dependency on unsupported Microsoft Membership framework
- Enabled cloud scalability by hosting the service on Azure App Service (Azure is the hosting only; sign-in does not use Microsoft Entra ID)
- Created a centralized identity management architecture
- Replaced Membership with a custom-built version of ASP.NET Identity, so no user had to reset a password
- Serves 50K+ daily authentications, with no security incidents and no identity drift
- Kept a planned rollback path, which limited a login issue affecting a few tenants
- Established a foundation for future feature expansion

The migration was accomplished with minimal risk through careful planning, proof-of-concept validation, and robust fallback mechanisms that proved invaluable during deployment.

## The Challenge
### Legacy System Limitations
Our product was a complex multi-tenant app ecosystem. It included a User Management system based on outdated technology:

- **Microsoft Membership**: No longer supported in modern .NET environments
- **Distributed Authentication**: Multiple modules each maintaining separate login pages
- **Technical Debt**: Growing maintenance overhead and security concerns
- **Feature Implementation Challenges**: Required redundant updates across multiple modules, increasing maintenance overhead
- **Scalability Constraints**: Legacy system hosted on VM-based IIS without auto-scaling capabilities

### Business Objectives
The goals were to:
- Reduce technical debt by eliminating deprecated technology
- Centralize identity management capabilities
- Streamline engineering efforts for future feature implementations
- Improve scalability to handle variable demand
- Maintain system stability throughout the transition

## Solution Approach
### Assessment & Strategy
After I finished analyzing the current applications, APIs, and dependencies, I crafted a migration strategy that focused on:

✅ **Minimal Disruption**: Ensuring tenant applications remained functional throughout the transition.

✅ **Phased Implementation**: Breaking the migration into manageable segments to reduce risk.

✅ **Fallback Mechanisms**: Building safety nets to ensure business continuity.

✅ **Database Compatibility**: Preserving existing schema where possible to minimize disruption.

### Why This Approach?
To ensure a seamless transition, we prioritized solutions that required minimal changes for end-users while maximizing scalability. Here’s what guided our approach:


### Key Strategic Decisions
Several critical decisions shaped the migration approach:
- **Why We Rejected a Full Identity Migration**: Moving fully to the standard ASP.NET Identity would have added cost without much benefit:
 - All users would have been forced to reset passwords.
 - Dual implementation was needed during transition, complicating development.
 - Dependent modules required extensive modifications.
- **Custom Version of ASP.NET Identity**: Instead, I implemented a custom version of ASP.NET Identity myself. Users kept their existing credentials, and nobody was forced to reset a password.
- **Custom Identity Server Implementation**: Rather than adopting a third-party identity provider that required complex data migration, I created a centralized identity layer. This layer is built on our newly migrated authentication service.
- **Code Rebuild vs. Refactor**: We rebuilt the authentication service while preserving existing interfaces, ensuring dependent systems remained unaffected. This allowed us to modernize the core without disrupting external integrations.

<img src="/case-study/User management-architecture-refactor-rebuild.png" alt="Architecture diagram: the authentication service is rebuilt and the user management API refactored out of the legacy Membership code. Both use the existing tenant database tables, and moving to the Microsoft Identity schema was rejected." class="p-5 bg-white rounded-2xl mt-2" />

## Migration Roadmap
The migration plan included:
- Initial assessment and proof-of-concept validation
- Stakeholder presentations and approval process
- Phased implementation with built-in fallback mechanisms
- Gradual elimination of Membership dependencies
- Strategic preservation of database structure
- Development of centralized identity layer

## Technical Implementation
### Phase 1: Authentication Service Migration
- Rebuilt authentication service in .NET Core while maintaining identical payload and response bodies
- Implemented robust fallback mechanism to legacy service
- Released new service without changes to dependent systems

### Phase 2: API Modernization
- Migrated User Management APIs from .NET Framework to .NET Core
- Eliminated Membership code dependencies while preserving database structure
- Leveraged existing .NET Core service infrastructure

### Phase 3: Centralized Identity Implementation
- Developed UI layer on top of authentication service
- Consolidated login and SSO capabilities into centralized service
- Created foundation for unified authentication across all modules

## Challenges & Solutions
### Deployment Challenge
**Challenge**: After initial deployment, the migrated system failed logins for a few tenants whose usernames and emails didn't match.

**Solution**: The planned rollback put the affected tenants back on the old system as soon as we decided to switch. The full story is in [Production Lessons](#production-lessons).

### Database Schema Challenge
**Challenge**: Changing the database schema means updating each tenant's database. This could cause major disruptions.

**Solution**: Keep the current database structure. Remove code dependencies. This balances reducing technical debt with managing implementation risk.

### User Experience Considerations
**Challenge**: Migrations often cause login issues and force password resets, frustrating users. Our goal was a frictionless experience.

**Solution**: 
- **Preserved Login Experience**: The new authentication system maintained existing login endpoints and payload structures to ensure dependent applications continued to function without modification.
- **Zero Forced Password Resets**: Users could continue using their existing credentials without needing to reset passwords, avoiding unnecessary friction.
- **Minimal User Impact Strategy**: The migration focused on backend improvements, so the login experience stayed the same. The exception was a few tenants whose logins failed after the first deployment, until we rolled back.
- **Proactive Monitoring**: I closely monitored login requests post-migration to detect anomalies and ensure a seamless transition.

## Production Lessons
### Incident 1: When Username Wasn't Email
**What happened.** After the production deployment, logins started failing for a few tenants. Most tenants worked fine.

**Root cause.** The tenants had never followed one standard for usernames. For most of them, username and email were the same value, and the new service worked. For the few where the two were different, it failed. Our test data had only covered the common case.

**Response.** It took about 1 to 2 hours to see the pattern and decide to roll back. The rollback had been planned from day one, so it was a switch, not an emergency fix. Affected tenants were back on the old system right away.

**Fixing it properly.** After the rollback I pulled authentication logs from every tenant, not only the ones that failed. That gave me the full list of username and email patterns in use. I recreated those patterns in lower environments, fixed the service to handle each one, and tested against that data. The second deployment went through with no issues.

**What this changed.** Before any identity change now, I check real data from every tenant first. In a multi-tenant system, the tenants that don't follow the standard are the ones that break things.

**Result.** 50,000+ daily authentications on the new system, no forced password resets, and no data lost during the incident or the rollback.

### Incident 2: One Tenant Slowing Down Everyone
**What happened.** While the service still ran on IaaS virtual machines, other services on the same infrastructure started slowing down. We traced it to resource contention caused by a single tenant, a classic noisy neighbor problem.

**Root cause.** That tenant had a very large set of roles and permissions. To generate a login token, the service used Entity Framework Core to load the full role and permission data, even though the token only needed the role names. For most tenants this cost nothing. For this one tenant, every login loaded a large amount of data, and the CPU and memory load spilled over onto other services.

**Fix.** I changed the query to select only the role names before generating the token, instead of loading full entities. Every login now does a small, fixed amount of work, no matter how large a tenant's permission set is.

**What this changed.** In a multi-tenant system, the per-tenant data size is not under your control. I now check what EF Core actually queries on hot paths like login, and load only what the caller needs.

## Business Impact
### Immediate Wins
- **Eliminated Legacy Dependencies**: Removed reliance on unsupported Microsoft Membership.
- **Cloud-Ready Architecture**: New implementation deployed on Azure App Service with auto-scaling capabilities.
- **Improved System Resilience**: Fallback mechanisms proved effective during deployment challenges.

### Long-Term Gains
- **Reduced Operational Risk**: By removing deprecated technology, we minimized security vulnerabilities and long-term stability risks.
- **Improved Scalability**: Azure App Service deployment automatically scales to meet demand fluctuations.
- **Engineering Efficiency**: Centralized identity management reduces duplicate implementation efforts for new features.
- **Future-Ready Foundation**: Architecture supports addition of modern authentication features like 2FA.

### Future Enhancements
Next, we’re enhancing the **UI authentication flow** and expanding **SSO**, making access even smoother.

Facing similar migration challenges? **[Let's discuss your architecture](/contact/)**.