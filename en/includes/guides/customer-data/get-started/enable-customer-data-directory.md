{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}
{% set cd_lower = "Customer Data Directory" %}

<h1>Enable {{ cd_lower }}</h1>

The {{ cd_name }} is disabled by default. Enable it for your organization from the **Customer Data** page in the Console.

{% if product_name == "WSO2 Identity Server" %}
!!! note "Before you begin"
    The {{ cd_name }} has to be deployed and connected to {{ product_name }}.
{% endif %}

!!! note
    Only a root organization can enable the {{ cd_name }}. A child organization uses the {{ cd_name }} when the root organization includes the child organization in **Organization Access Settings**. See [Configure CDD access for child organizations]({{base_path}}/guides/customer-data/administration/configure-child-organization-access/#choose-the-child-organizations-that-use-cdd).

## Enable {{ cd_lower }}

1. On the Console, go to **Customer Data** in the left navigation pane.
2. Turn on the **Enable {{ cd_name }}** toggle.

Once enabled, the page shows the profiles collected for your organization, along with **Organization Access Settings**, **Profile Attributes**, **Unification Rules**, and **Review Tasks**. Select **Settings** at the top of the page to configure how the {{ cd_name }} behaves for your organization.

![Customer Data page with the Customer Data Directory enabled and its configuration sections]({{base_path}}/assets/img/guides/customer-data/enable-cdd-toggle.png){: width="800" style="display: block; margin: 0; border: 0.3px solid lightgrey;"}

When you enable the {{ cd_name }} for the first time, the service imports the attributes of your organization from {{ product_name }} as [identity attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes), and creates the mandatory **Identity Data** consent category.

## Disable {{ cd_lower }}

To turn the feature off again,

1. On the Console, go to **Customer Data** in the left navigation pane.
2. Turn off the **Enable {{ cd_name }}** toggle.

The {{ cd_name }} keeps existing profiles, profile attributes, and unification rules while the feature is disabled, with these exceptions:

- Temporary profiles that reach the end of their retention period are still deleted. See [Temporary profile retention]({{base_path}}/guides/customer-data/concepts/profiles/#temporary-profile-retention).
- Changes that you make in {{ product_name }} while the feature is disabled, such as new or updated users, are not synced to the {{ cd_name }}, even after you enable it again.

## Next steps

{% if product_name == "WSO2 Identity Server" %}

- [Try the Wayfinder quickstart]({{base_path}}/guides/customer-data/get-started/unify-profiles/) to save a trip as a guest and verify the unified profile.

{% endif %}

- Learn how [profiles]({{base_path}}/guides/customer-data/concepts/profiles) and [profile unification]({{base_path}}/guides/customer-data/concepts/profile-unification) work.
- [Set up API access]({{base_path}}/guides/customer-data/get-started/set-up-api-access) for the applications that call the {{ cd_name }}.
- Define the [profile attributes]({{base_path}}/guides/customer-data/profile-data/manage-profile-attributes) and the [unification rules]({{base_path}}/guides/customer-data/profile-unification/manage-unification-rules) of your organization.
- Choose when matching profiles are unified automatically in [Configure matching confidence]({{base_path}}/guides/customer-data/profile-unification/configure-matching-confidence).

{% endif %}
