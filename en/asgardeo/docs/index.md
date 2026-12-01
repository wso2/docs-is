---
template: templates/guided-home-page.html

# The home page content is the Markdown below, so it reads well in any
# Markdown renderer or converter. These hints only style it on this site:
# templates/guided-home-page.html renders it, and en/home_page.py merges the
# two. List one entry per `##` section, in order, with one icon per item and
# one logo per framework, also in order.
home:
  sections:
    - layout: steps
      featured: true
      eyebrow: Start here
      logos:
        - react
        - nextjs
        - angular
        - vue
        - nuxt
        - javascript
        - node
        - expressjs
        - dotnet
        - spring-boot
    - layout: tiles
      eyebrow: Guides
      icons:
        - octicons/browser-24
        - octicons/key-24
        - octicons/shield-check-24
        - octicons/people-24
        - octicons/person-24
        - octicons/organization-24
        - octicons/paintbrush-16
        - octicons/dependabot-24
    - layout: stages
      eyebrow: Go live
      icons:
        - octicons/globe-24
        - octicons/mail-24
        - octicons/shield-lock-24
        - octicons/plug-24
        - octicons/pulse-24
        - octicons/graph-24
    - layout: tiles
      eyebrow: Developer resources
      icons:
        - octicons/code-24
        - octicons/package-24
        - octicons/beaker-24
        - octicons/mortar-board-24
    - layout: links
      eyebrow: Community and support
      icons:
        - octicons/comment-discussion-24
        - octicons/mark-github-16
        - octicons/briefcase-24
---


# WSO2 Identity Platform documentation

Learn how to build a seamless login experience for your applications using WSO2 Identity Platform.

## Get up and running in three steps

New to WSO2 Identity Platform? Create your account, explore the Console, and add login to your first app.

<div class="row">

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

### 1. Create your account

Sign up for WSO2 Identity Platform and set up your first organization in minutes.

[Create an account →](get-started/create-identity-platform-account.md)

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

### 2. Explore the platform

Take a tour of the Console and try login with a sample application.

[Explore the Console →](get-started/explore-identity-platform.md)

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

### 3. Integrate your app

Pick your framework for a step-by-step guide, or start from a sample app.

- [React](quick-starts/react.md)
- [Next.js](quick-starts/nextjs.md)
- [Angular](quick-starts/angular.md)
- [Vue](quick-starts/vue.md)
- [Nuxt](quick-starts/nuxt.md)
- [JavaScript](quick-starts/javascript.md)
- [Node.js](quick-starts/nodejs.md)
- [Express.js](complete-guides/expressjs/introduction.md)
- [.NET](complete-guides/dotnet/introduction.md)
- [Spring Boot](quick-starts/springboot.md)

[See all integration options →](get-started/start-integrating-apps/index.md)

</div></div>

</div>

## Explore by capability

Go straight to the guides for the identity feature you are working on.

<div class="row">

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Applications](guides/applications/index.md)**

Register web, mobile, and machine-to-machine apps.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Authentication](guides/authentication/index.md)**

Passwordless login, MFA, social login, and adaptive flows.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Authorization](guides/authorization/index.md)**

Role-based access control and API authorization.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[User management](guides/users/index.md)**

Users, groups, roles, and connected user stores.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[User self-service](guides/user-self-service/index.md)**

Self sign-up, account recovery, and My Account.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Organizations](guides/organization-management/index.md)**

Build B2B apps with organizations and delegated administration.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Branding](guides/branding/index.md)**

Customize login pages, emails, and text to match your brand.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Agentic AI](guides/agentic-ai/ai-agents/index.md)**

Give AI agents an identity and secure MCP servers.

</div></div>

</div>

## Get ready for production

Prepare your organization for real users, then monitor and improve it.

<div class="row">

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Custom domain](guides/branding/configure-custom-domains.md)**

Serve login pages from your own domain.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Notifications](guides/notification-channels/configure-email-provider.md)**

Send emails and SMS through your own providers.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Account security](guides/account-configurations/index.md)**

Set login security, account recovery, and onboarding policies.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Extend](guides/service-extensions/understanding-service-extensions.md)**

Add your own logic to flows with service extensions.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Monitor](guides/identity-platform-logs/index.md)**

Review audit and diagnostic logs.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Analyze](guides/insights/index.md)**

Track sign-ins and user activity with insights.

</div></div>

</div>

## Build on WSO2 Identity Platform

APIs, SDKs, and working samples to extend and integrate the platform.

<div class="row">

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[APIs](apis/index.md)**

REST APIs to manage and extend your organization.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[SDKs and integrations](integrations/index.md)**

Libraries for web, mobile, and backend apps.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Sample apps](get-started/try-samples/index.md)**

Run working apps against your organization.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Tutorials](tutorials/index.md)**

End-to-end scenarios to learn by doing.

</div></div>

</div>

## Get help and contribute

<div class="row">

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Join the community](https://discord.com/invite/wso2)**

Ask questions and learn from other developers on Discord.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Improve the docs](https://github.com/wso2/docs-is/issues)**

Report a docs issue or suggest a change on GitHub.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Get enterprise support](https://wso2.com/identity-platform/pricing/)**

Explore plans with support from WSO2 experts.

</div></div>

</div>
