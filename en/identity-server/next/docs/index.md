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
        - expressjs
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
      eyebrow: Setup
      icons:
        - octicons/download-24
        - octicons/gear-24
        - octicons/shield-lock-24
        - octicons/container-24
        - octicons/pulse-24
        - octicons/sync-24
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


# WSO2 Identity Server documentation

Learn how to build a seamless login experience for your applications using WSO2 Identity Server.

## Get up and running in three steps

New to WSO2 Identity Server? Learn the basics, run the server on your machine, and add login to your first app.

<div class="row">

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

### 1. Learn the basics

See what WSO2 Identity Server does and the concepts you will use as you build.

[Read the introduction →](get-started/quick-start-guide.md)

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

### 2. Set up the server

Download the server, start it, and sign in to the Console in a few minutes.

[Follow the quick setup →](get-started/quick-set-up.md)

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

### 3. Integrate your app

Pick your framework for a step-by-step quickstart, or start from a sample app.

- [React](quick-starts/react.md)
- [Next.js](quick-starts/nextjs.md)
- [Angular](quick-starts/angular.md)
- [Vue](quick-starts/vue.md)
- [Nuxt](quick-starts/nuxt.md)
- [JavaScript](quick-starts/javascript.md)
- [Express.js](quick-starts/expressjs.md)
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

Users, groups, roles, and user stores.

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

## Take it to production

Follow the server lifecycle, from the first install to keeping it up to date.

<div class="row">

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Install](deploy/get-started/install.md)**

Check the requirements and install the server.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Configure](deploy/configure/user-stores/index.md)**

Connect user stores and databases.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Secure](deploy/security/security-guidelines/index.md)**

Harden the server with the security guidelines.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Deploy](deploy/deployment-guide.md)**

Choose a deployment pattern and roll it out.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Monitor](deploy/monitor/index.md)**

Track logs, metrics, and server health.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Upgrade](deploy/upgrade/upgrade-wso2-is.md)**

Move to the latest version with confidence.

</div></div>

</div>

## Build on WSO2 Identity Server

APIs, SDKs, and working samples to extend and integrate the server.

<div class="row">

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[APIs](apis/index.md)**

REST APIs to manage and extend the server.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[SDKs and integrations](integrations/index.md)**

Libraries for web, mobile, and backend apps.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Sample apps](get-started/try-samples/index.md)**

Run working apps against your server.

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

**[Contribute on GitHub](https://github.com/wso2/product-is/wiki/Contributing-to-Identity-Server)**

Report issues and contribute to WSO2 Identity Server.

</div></div>

<div class="col col--6 margin-bottom--md"><div class="card padding--md">

**[Get enterprise support](https://wso2.com/subscription/)**

Work with WSO2 experts through a support subscription.

</div></div>

</div>
