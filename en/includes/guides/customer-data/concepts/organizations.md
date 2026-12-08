{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Organizations

With [organizations]({{base_path}}/guides/organization-management/), a root organization serves business customers or partners through child organizations. The {{ cd_name }} (CDD) follows the same structure. Each organization that uses CDD has its own profiles, and the root organization owns the configuration that its child organizations work with.

## Root and child organizations

The root organization [enables]({{base_path}}/guides/customer-data/get-started/enable-customer-data-directory) CDD. A child organization can't enable CDD on its own. It uses CDD when both of these are true:

- CDD is enabled in the root organization.
- The root organization's **organization access** includes the child organization.

Until the root organization sets the organization access, only the root organization uses CDD. The organization access can include every child organization, or selected child organizations, with or without the organizations below them. See [Choose the child organizations that use CDD]({{base_path}}/guides/customer-data/administration/configure-child-organization-access/#choose-the-child-organizations-that-use-cdd).

A child organization that is disabled or deleted in {{ product_name }} can no longer use CDD.

## Data isolation

Each organization keeps its own profiles and review tasks:

- A profile belongs to one organization. The profiles of a child organization are unified only with each other, never with the profiles of the root organization or of another child organization.
- The application data, consent records, and profile cookie of a profile stay with the profile, in its organization.
- Each organization reviews its own matches. An administrator of a child organization decides on the review tasks of that child organization.

An application reads and writes the profiles of one organization at a time: the organization that its access token was issued for. See [Requests and access tokens](#requests-and-access-tokens).

## What a child organization inherits

A child organization keeps its own profiles and review tasks. Everything else comes from the root organization, and is read-only in the child organization.

| | In a child organization |
| --- | --- |
| Profiles | Its own. |
| Review tasks | Its own. An administrator of the child organization reviews its matches. |
| Enablement | Follows the root organization and its organization access. |
| Identity attributes | Inherited from the root organization, as child organizations inherit its attributes in {{ product_name }}. They stay in sync through the root organization. |
| Traits and application data attributes | Only those the root organization shares with it. |
| Unification rules | Only those the root organization shares with it. |
| Matching confidence | The [matching confidence]({{base_path}}/guides/customer-data/profile-unification/configure-matching-confidence) settings of the root organization, including automatic unification. |
| Temporary profiles | Kept and cleaned up on the schedule of the root organization. |
| Consent categories | Those of the root organization. Each profile of a child organization has its own consent records. |
| Allowed origins | Those of the root organization. Its requests arrive under the path of the root organization. |

A child organization can't change settings, create or change profile attributes, unification rules, or consent categories, or share anything.

## Sharing with child organizations

The root organization shares definitions, never profile data. It can share:

- **Traits and application data attributes.** Identity attributes aren't shared, because child organizations inherit them.
- **Unification rules.**

For each attribute or rule, the root organization chooses who it's shared with: no child organization, every child organization, or selected child organizations. A selected child organization can include the organizations below it, including those created later.

In a child organization, a shared attribute or rule is labelled **Shared**, and an identity attribute **Inherited**. Neither can be changed there. A child organization sees a shared attribute only while its organization access includes it.

A shared rule is available in a child organization only when the child organization also sees the attribute that the rule compares. A rule on an identity attribute is available without attribute sharing, because child organizations inherit identity attributes. A rule on a trait is available only after the root organization shares that attribute with the same child organizations. The rule must also be enabled in the root organization to run. In a child organization, shared rules keep the order the root organization gave them.

When the root organization stops sharing an attribute or a rule, child organizations stop seeing it straight away. Profiles already unified in a child organization stay unified.

To share attributes and rules, see [Share profile attributes and unification rules]({{base_path}}/guides/customer-data/administration/share-profile-attributes-and-rules/).

## Requests and access tokens

The request path names the organization:

| Organization | Path |
| --- | --- |
| Root organization | `{{content.cds.baseUrl}}/cds/api/v1` |
| Child organization | `{{content.cds.baseUrl}}/o/<organization_id>/cds/api/v1` |

A request for a child organization uses the path of the child organization inside the root organization.

The access token must be issued for the organization in the path. A token of the root organization doesn't work under the path of a child organization. A token of a child organization doesn't work under the path of the root organization. Both get `401` with the `CDS-10002` error code.

In a child organization, each operation needs an `internal_org_cds_*` scope. For profile attributes, unification rules, settings, and consent categories, child organizations have view scopes only. See [Set up API access]({{base_path}}/guides/customer-data/get-started/set-up-api-access/#get-an-access-token-for-a-child-organization).

## The organization tree

CDD keeps its own copy of the organization tree, and needs it before the root organization chooses the child organizations that use CDD. The root organization syncs the tree once. After the first sync, {{ product_name }} sends CDD every child organization that is created, updated, or deleted, so the tree normally stays current without another sync. {% if product_name == "WSO2 Identity Server" %}For missed changes, see [Data sync with {{ product_name }}]({{base_path}}/guides/customer-data/#data-sync-with-wso2-identity-server).{% endif %} See [Sync the organization tree]({{base_path}}/guides/customer-data/administration/configure-child-organization-access/#sync-the-organization-tree).

## Related

- [Configure CDD access for child organizations]({{base_path}}/guides/customer-data/administration/configure-child-organization-access/)
- [Set up API access]({{base_path}}/guides/customer-data/get-started/set-up-api-access/)
- [Consent]({{base_path}}/guides/customer-data/concepts/consent)
- [Organization management]({{base_path}}/guides/organization-management/)

{% endif %}
