{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Link anonymous profiles to users

Link an anonymous visitor's temporary profile to the authenticated user with the profile cookie or the link API. For the lifecycle and a comparison of the methods, see [Link a temporary profile to a user]({{base_path}}/guides/customer-data/concepts/profiles/#link-a-temporary-profile-to-a-user).

## Before you begin

- [Enable CDD]({{base_path}}/guides/customer-data/get-started/enable-customer-data-directory/) and [set up API access]({{base_path}}/guides/customer-data/get-started/set-up-api-access/) for your backend.
- [Create a temporary profile]({{base_path}}/guides/customer-data/profiles/manage-profiles/#create-a-temporary-profile) and keep its `profile_id` and `anonymous_profile_tracker` in the visitor's server-side session.
- Choose a method. The profile cookie requires a shared, trusted parent domain. The link API requires the `internal_cds_profile_link` scope and an authenticated user ID.

{% include "../fragments/link-profiles-to-users.md" %}

## Related

- [Unify anonymous and registered profiles]({{base_path}}/guides/customer-data/use-cases/unify-anonymous-and-registered-profiles/)
- [Accumulate data across multiple devices]({{base_path}}/guides/customer-data/use-cases/accumulate-data-across-devices/)
- [Manage profiles]({{base_path}}/guides/customer-data/profiles/manage-profiles/)

{% endif %}
