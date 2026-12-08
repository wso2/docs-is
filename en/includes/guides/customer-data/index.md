{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}
{% set cd_short = "CDD" %}

# Customer data

The {{ cd_name }} ({{ cd_short }}) collects and unifies data about your end users across every interaction with your applications. It gives each user a single profile that represents who they are and what they have done across your applications.

!!! note
    You need to enable the {{ cd_name }} for your organization before you start. See [Enable {{ cd_name }}]({{base_path}}/guides/customer-data/enable-customer-data-directory).

{% if product_name == "WSO2 Identity Server" %}
In {{ product_name }}, the {{ cd_name }} runs as a separate service beside the Identity Server. It has to be deployed and connected to the Identity Server before you enable it for an organization.
{% endif %}

## What you can do with it

- **Capture anonymous activity:** Capture what a visitor favorites, submits, or browses, before they ever create an account or sign in.
- **Keep the data when they sign up:** When the visitor signs up or signs in, {{ cd_short }} links the anonymous profile to the user. The link comes from the profile cookie or the link API. If the user already has a permanent profile, {{ cd_short }} merges the anonymous profile into it. Otherwise, the anonymous profile becomes the user's permanent profile. Either way, activity from before the account existed carries over.
- **Unify a person across devices and applications:** Bring user data together into a single profile. After sign-in, the `user_id` links the data. Before sign-in, a matching identifier such as an email address does.
- **Control what a profile holds and how it merges:** Define profile attributes, their data types, and merge strategies. When two profiles merge, the merge strategy decides whether the values of both profiles are combined or the incoming value replaces the existing one.

## Where to start

| Read | What it covers |
| --- | --- |
| [Enable {{ cd_name }}]({{base_path}}/guides/customer-data/enable-customer-data-directory) | Turn the feature on from the **Customer Data** page. |
| [Profiles]({{base_path}}/guides/customer-data/concepts/profiles) | The shape of a profile and how anonymous and permanent profiles relate. |
| [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes) | Attribute types, mutability, and merge strategies. |
| [Unification rules]({{base_path}}/guides/customer-data/concepts/unification-rules) | When two records get merged into one. |
| [Consent]({{base_path}}/guides/customer-data/concepts/consent) | Consent categories, and how consent decides which attributes an application reads. |
| [Manage profile attributes]({{base_path}}/guides/customer-data/guides/manage-profile-attributes) | Add, edit, and delete the profile attributes of your organization. |
| [Manage unification rules]({{base_path}}/guides/customer-data/guides/manage-unification-rules) | Create, reorder, disable, and delete unification rules. |
| [Configure matching confidence]({{base_path}}/guides/customer-data/guides/configure-matching-confidence) | When matching profiles are unified automatically and when they wait for administrator review. |
| [Review profile matches]({{base_path}}/guides/customer-data/guides/review-profile-matches) | Merge or reject the profile pairs that wait for review. |
| [{% if product_name == "WSO2 Identity Server" %}Configure tolerant matching{% else %}Tolerant matching{% endif %}]({{base_path}}/guides/customer-data/guides/configure-tolerant-matching) | Match profiles despite typos and spelling variations. |
| [Search profiles]({{base_path}}/guides/customer-data/guides/search-profiles) | Find profiles by exact values or by similarity. |
| [Manage consent]({{base_path}}/guides/customer-data/guides/manage-consent) | Create consent categories, record the consent of a profile, and read profiles through consent. |
| [Customer data in organizations]({{base_path}}/guides/customer-data/guides/customer-data-in-organizations) | What child organizations inherit, and how to share profile attributes and unification rules with them. |
| [Best practices]({{base_path}}/guides/customer-data/guides/best-practices) | Which attributes to trust for unification, and how to keep unification safe. |
| [Use cases]({{base_path}}/guides/customer-data/use-cases/) | Common integration patterns for unifying activity across sessions, devices, and applications. |
| [{{ cd_name }} API]({{base_path}}/apis/customer-data-directory-rest-api/) | The API reference. |

{% if product_name == "WSO2 Identity Server" %}

{{ product_name }} also has a debugging guide:

| Read | What it covers |
| --- | --- |
| [Debug the {{ cd_name }}]({{base_path}}/guides/customer-data/debug-customer-data-directory) | Find the logs, and run the {{ cd_name }} under a debugger. |

{% endif %}
{% endif %}
