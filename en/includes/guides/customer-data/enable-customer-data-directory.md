{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}
{% set cd_lower = "Customer Data Directory" %}

<h1>Enable {{ cd_lower }}</h1>

The {{ cd_name }} is disabled by default. Enable it for your organization from the **Customer Data** page in the Console.

{% if product_name == "WSO2 Identity Server" %}
!!! note "Before you begin"
    The {{ cd_name }} has to be deployed and connected to {{ product_name }}.

Enabling the {{ cd_name }} for an organization also creates an application named **Customer Data Service** in it, through which the service calls {{ product_name }} for that organization. The application is not listed under **Applications**, and you cannot edit or delete it.
{% endif %}

!!! note
    Only a root organization can enable the {{ cd_name }}. A child organization uses the {{ cd_name }} when the root organization includes the child organization in **Organization Access Settings**. See [Customer data in organizations]({{base_path}}/guides/customer-data/guides/customer-data-in-organizations/#choose-the-child-organizations-that-use-cdd).

## Enable {{ cd_lower }}

1. On the Console, go to **Customer Data** in the left navigation pane.
2. Turn on the **Enable {{ cd_name }}** toggle.

Once enabled, the page shows the profiles collected for your organization, along with **Organization Access Settings**, **Profile Attributes**, **Unification Rules**, and **Review Tasks**. Select **Settings** at the top of the page to configure how the {{ cd_name }} behaves for your organization.

When you enable the {{ cd_name }} for the first time, the service imports the attributes of your organization from {{ product_name }} as [identity attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes), and creates the mandatory **Identity Data** consent category.

![Enable {{ cd_name }}]({{base_path}}/assets/img/guides/customer-data/enable-cdd-toggle.png){: width="auto" style="display: block; margin: 0;"}

## Disable {{ cd_lower }}

To turn the feature off again,

1. On the Console, go to **Customer Data** in the left navigation pane.
2. Turn off the **Enable {{ cd_name }}** toggle.

The {{ cd_name }} keeps existing profiles, profile attributes, and unification rules while the feature is disabled, with these exceptions:

- Temporary profiles that reach the end of their retention period are still deleted. See [Temporary profile retention]({{base_path}}/guides/customer-data/concepts/profiles/#temporary-profile-retention).
- Changes that you make in {{ product_name }} while the feature is disabled, such as new or updated users, are not synced to the {{ cd_name }}, even after you enable it again.

## Next steps

- Learn what a [Profile]({{base_path}}/guides/customer-data/concepts/profiles) is and how anonymous activity gets attached to a user.
- Review the [Profile attributes]({{base_path}}/guides/customer-data/concepts/profile-attributes) defined for your organization.
- Configure [Unification rules]({{base_path}}/guides/customer-data/concepts/unification-rules) that decide when two profiles should be merged.
{% endif %}
