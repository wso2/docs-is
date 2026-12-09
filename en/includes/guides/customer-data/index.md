{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}
{% set cd_short = "CDD" %}

# Customer data

The {{ cd_name }} ({{ cd_short }}) collects and unifies data about your end users across every interaction with your applications. It gives each user a single profile that represents who they are and what they have done across your applications.

!!! note
    You need to enable the {{ cd_name }} for your organization before you start. See [Enable {{ cd_name }}]({{base_path}}/guides/customer-data/get-started/enable-customer-data-directory).

{% if product_name == "WSO2 Identity Server" %}
In {{ product_name }}, the {{ cd_name }} runs as a separate service beside the Identity Server. It has to be deployed and connected to the Identity Server before you enable it for an organization.

!!! tip "Try {{ cd_short }}"
    Follow the [quickstart]({{base_path}}/guides/customer-data/get-started/unify-profiles/) to capture anonymous activity, create a user account, and verify their unified profile with `curl`.
{% endif %}

## What you can do with it

- **Capture anonymous activity:** Capture what a visitor favorites, submits, or browses, before they ever create an account or sign in.
- **Keep the data when they sign up:** When the visitor signs up or signs in, {{ cd_short }} links the anonymous profile to the user. The link comes from the profile cookie or the link API. If the user already has a permanent profile, {{ cd_short }} merges the anonymous profile into it. Otherwise, the anonymous profile becomes the user's permanent profile. Either way, activity from before the account existed carries over.
- **Unify a person across devices and applications:** Bring user data together into a single profile. After sign-in, the `user_id` links the data. Before sign-in, a matching identifier such as an email address does.
- **Control what a profile holds and how it merges:** Define profile attributes, their data types, and merge strategies. When two profiles merge, the merge strategy decides whether the values of both profiles are combined or the incoming value replaces the existing one.

## Where to start

The guides are grouped by what you want to do.

### Learn the concepts

| Read | What it covers |
| --- | --- |
| [Profiles]({{base_path}}/guides/customer-data/concepts/profiles) | The shape of a profile, how temporary and permanent profiles relate, and how a profile is linked to a user. |
| [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes) | Attribute types, mutability, and merge strategies. |
| [Profile unification]({{base_path}}/guides/customer-data/concepts/profile-unification) | How unification rules find matching profiles, and what happens to a match. |
| [Tolerant matching]({{base_path}}/guides/customer-data/concepts/profile-unification/#tolerant-matching) | How profiles match despite typos and spelling variations. |
| [Consent]({{base_path}}/guides/customer-data/concepts/consent) | Consent categories, and how consent decides which attributes an application reads. |
| [Organizations]({{base_path}}/guides/customer-data/concepts/organizations) | What child organizations inherit, and how their data is kept apart. |

### Set up the {{ cd_name }}

| Read | What it covers |
| --- | --- |
| [Enable {{ cd_name }}]({{base_path}}/guides/customer-data/get-started/enable-customer-data-directory) | Turn the feature on from the **Customer Data** page. |
| [Set up API access]({{base_path}}/guides/customer-data/get-started/set-up-api-access) | Set up an application, get an access token, and choose scopes. |
| [Manage profile attributes]({{base_path}}/guides/customer-data/profile-data/manage-profile-attributes) | Add, edit, and delete the profile attributes of your organization. |
| [Manage consent categories]({{base_path}}/guides/customer-data/profile-data/manage-consent-categories) | Create, view, update, and delete consent categories. |
| [Manage unification rules]({{base_path}}/guides/customer-data/profile-unification/manage-unification-rules) | Create, reorder, disable, and delete unification rules. |
| [Configure matching confidence]({{base_path}}/guides/customer-data/profile-unification/configure-matching-confidence) | When matching profiles are unified automatically and when they wait for administrator review. |
| [Configure application access and profile retention]({{base_path}}/guides/customer-data/administration/configure-access-and-retention) | Allowed origins, applications with full profile access, and temporary profile retention. |
| [Configure CDD access for child organizations]({{base_path}}/guides/customer-data/administration/configure-child-organization-access) | Choose the child organizations that use the {{ cd_name }}, and configure their access. |
| [Share profile attributes and unification rules]({{base_path}}/guides/customer-data/administration/share-profile-attributes-and-rules/) | Share definitions with the child organizations that need them. |
| [Best practices]({{base_path}}/guides/customer-data/best-practices) | Which attributes to trust for unification, and how to keep unification safe. |

### Integrate your applications

| Read | What it covers |
| --- | --- |
| [Use cases]({{base_path}}/guides/customer-data/use-cases/) | Common integration patterns for unifying activity across sessions, devices, and applications. |
| [API resources and scopes]({{base_path}}/references/customer-data/api-resources-and-scopes/) | Find the API resources and scopes for root and child organizations. |
| [{{ cd_name }} API]({{base_path}}/apis/customer-data-directory-rest-api/) | The API reference. |

### Work with profiles

| Read | What it covers |
| --- | --- |
| [Manage profiles]({{base_path}}/guides/customer-data/profiles/manage-profiles) | View, create, update, and delete profiles. |
| [Search profiles]({{base_path}}/guides/customer-data/profiles/search-profiles/) | Find profiles by exact values, similar values, or both. |
| [Link anonymous profiles to users]({{base_path}}/guides/customer-data/profiles/link-anonymous-profiles-to-users/) | Use the profile cookie or link API after the user authenticates. |
| [Review profile matches]({{base_path}}/guides/customer-data/profile-unification/review-profile-matches) | Merge or reject the profile pairs that wait for review. |
| [Record and use profile consent]({{base_path}}/guides/customer-data/profiles/record-and-use-profile-consent/) | Record consent choices and read permitted profile attributes. |

{% if product_name == "WSO2 Identity Server" %}

{{ product_name }} also has a debugging guide:

| Read | What it covers |
| --- | --- |
| [Troubleshoot CDD]({{base_path}}/guides/customer-data/administration/troubleshoot-cdd) | Find the logs, and run the {{ cd_name }} under a debugger. |

{% endif %}

{% if product_name == "WSO2 Identity Server" %}

## Data sync with {{ product_name }}

{{ product_name }} is the source of the users, user attributes, and organizations that {{ cd_short }} works with. It sends each change to {{ cd_short }} as it happens, so you don't copy this data yourself.

| When this happens in {{ product_name }} | {{ cd_short }} |
| --- | --- |
| A user is created. | Creates the user's permanent profile. |
| The attribute values of a user change. | Updates the identity attributes of the user's permanent profile. If the profile is missing, {{ cd_short }} creates it with the user's current attributes. |
| A user is deleted. | Deletes the user's permanent profile and the profiles merged into it. |
| A user signs in with the profile cookie. | Links the temporary profile of the cookie to the user. See [Link a temporary profile to a user]({{base_path}}/guides/customer-data/concepts/profiles/#link-a-temporary-profile-to-a-user). |
| A user attribute is added, updated, or deleted. | Updates the identity attributes of your organization. See [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes/#staying-in-sync-with-wso2-identity-server). |
| A child organization is created, updated, or deleted. | Updates its copy of the organization tree. See [Organizations]({{base_path}}/guides/customer-data/concepts/organizations/#the-organization-tree). |

Changes made while {{ cd_short }} is disabled for your organization aren't synced, even after you enable it again.

### If {{ cd_short }} is unavailable

User registration, sign-in, and profile updates in {{ product_name }} continue to work when {{ cd_short }} is unavailable.

!!! info "Automatic retry"
    {{ product_name }} automatically retries synchronization for user creation, updates to user attribute values, and user deletion if {{ cd_short }} is unavailable.

{{ product_name }} logs a warning if it cannot synchronize a change.

### Bring {{ cd_short }} back in sync

- **A missing permanent profile:** the next change to the user's attributes in {{ product_name }} creates it.
- **A missed sign-in link:** link the temporary profile from your backend with the link API. See [Link from your backend]({{base_path}}/guides/customer-data/profiles/link-anonymous-profiles-to-users/#link-from-your-backend).
- **Missed organization changes:** sync the organization tree again. See [Sync the organization tree]({{base_path}}/guides/customer-data/administration/configure-child-organization-access/#sync-the-organization-tree).

{% endif %}
{% endif %}
