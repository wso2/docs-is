{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# API resources and scopes

Each Customer Data Service API resource holds the scopes of one part of the {{ cd_name }} API. Each request in the {{ cd_name }} guides names the scope that it needs.

## API resources

<!-- vale WSO2-IAM.NoInformalAbbreviations = NO -->
| API resource | Scopes | Used in |
| --- | --- | --- |
| **Customer Data Service profile management API** | `internal_cds_profile_view`, `internal_cds_profile_create`, `internal_cds_profile_update`, `internal_cds_profile_delete`, `internal_cds_profile_link`, `internal_cds_profile_consent_view`, `internal_cds_profile_consent_update` | The [use cases]({{base_path}}/guides/customer-data/use-cases/), [Find profiles]({{base_path}}/guides/customer-data/profiles/search-profiles/), and the consent records of profiles in [Record and use profile consent]({{base_path}}/guides/customer-data/profiles/record-and-use-profile-consent/) |
| **Customer Data Service profile schema attribute management API** | `internal_cds_profile_schema_view`, `internal_cds_profile_schema_create`, `internal_cds_profile_schema_update`, `internal_cds_profile_schema_delete`, `internal_cds_profile_schema_share_view`, `internal_cds_profile_schema_share_update` | [Manage profile attributes]({{base_path}}/guides/customer-data/profile-data/manage-profile-attributes), and sharing attributes in [Share profile attributes and unification rules]({{base_path}}/guides/customer-data/administration/share-profile-attributes-and-rules/) |
| **Customer Data Service profile unification rule management API** | `internal_cds_unification_rule_view`, `internal_cds_unification_rule_create`, `internal_cds_unification_rule_update`, `internal_cds_unification_rule_delete`, `internal_cds_unification_rule_share_view`, `internal_cds_unification_rule_share_update` | [Manage unification rules]({{base_path}}/guides/customer-data/profile-unification/manage-unification-rules), and sharing rules in [Share profile attributes and unification rules]({{base_path}}/guides/customer-data/administration/share-profile-attributes-and-rules/) |
| **Customer Data Service config management API** | `internal_cds_admin_config_view`, `internal_cds_admin_config_update` | [Configure matching confidence]({{base_path}}/guides/customer-data/profile-unification/configure-matching-confidence) and [Configure application access and profile retention]({{base_path}}/guides/customer-data/administration/configure-access-and-retention) |
| **Customer Data Service identity resolution API** | `internal_cds_identity_resolution_view`, `internal_cds_identity_resolution_update` | [Review profile matches]({{base_path}}/guides/customer-data/profile-unification/review-profile-matches) |
| **Customer Data Service consent category management API** | `internal_cds_consent_category_view`, `internal_cds_consent_category_create`, `internal_cds_consent_category_update`, `internal_cds_consent_category_delete` | [Manage consent categories]({{base_path}}/guides/customer-data/profile-data/manage-consent-categories) |
| **Customer Data Service organization management API** | `internal_cds_organization_view`, `internal_cds_organization_update` | [Configure CDD access for child organizations]({{base_path}}/guides/customer-data/administration/configure-child-organization-access) |
<!-- vale WSO2-IAM.NoInformalAbbreviations = YES -->

Use a separate M2M application for administration tasks, such as managing profile attributes, unification rules, consent categories, or settings. Don't give these scopes to the application that your customer-facing backend uses. The API resources whose names end with **(organization)** hold the `internal_org_cds_*` scopes of child organizations. See [Scopes of child organizations](#scopes-of-child-organizations).

## Scopes of child organizations

In a child organization, each operation needs the `internal_org_cds_*` scope that matches it:

| Scope | Allows |
| --- | --- |
| `internal_org_cds_profile_view`, `internal_org_cds_profile_create`, `internal_org_cds_profile_update`, `internal_org_cds_profile_delete` | Reading and managing the child organization's profiles. |
| `internal_org_cds_profile_link` | Linking an anonymous profile to a user. |
| `internal_org_cds_profile_consent_view`, `internal_org_cds_profile_consent_update` | Reading and updating the consents of the child organization's profiles. |
| `internal_org_cds_identity_resolution_view`, `internal_org_cds_identity_resolution_update` | Listing and deciding on review tasks. |
| `internal_org_cds_profile_schema_view` | Reading the profile attributes it inherits and is shared. |
| `internal_org_cds_unification_rule_view` | Reading the rules shared with it. |
| `internal_org_cds_admin_config_view` | Reading the settings it takes from the root organization. |
| `internal_org_cds_consent_category_view` | Reading consent categories. |

A child organization cannot change settings, create or change profile attributes and unification rules, or share anything. See [Organizations]({{base_path}}/guides/customer-data/concepts/organizations).

## Related

- [Set up API access]({{base_path}}/guides/customer-data/get-started/set-up-api-access/)
- [{{ cd_name }} API]({{base_path}}/apis/customer-data-directory-rest-api/)

{% endif %}
