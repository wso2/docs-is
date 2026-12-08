{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Tolerant matching

<span id="configure-tolerant-matching"></span>

Tolerant-matching explanation and configuration are now part of the unification documentation.

- <span id="how-values-are-compared"></span>[How values are compared]({{base_path}}/guides/customer-data/concepts/profile-unification/#how-values-are-compared)
- <span id="how-tolerant-matches-are-decided"></span>[How tolerant matches are decided]({{base_path}}/guides/customer-data/concepts/profile-unification/#how-tolerant-matches-are-decided)

{% if product_name == "WSO2 Identity Server" %}

- <span id="turn-tolerant-matching-on"></span>[Turn tolerant matching on]({{base_path}}/guides/customer-data/profile-unification/manage-unification-rules/#turn-tolerant-matching-on)
- <span id="turn-tolerant-matching-off"></span>[Turn tolerant matching off]({{base_path}}/guides/customer-data/profile-unification/manage-unification-rules/#turn-tolerant-matching-off)

{% endif %}

## Related

See [Profile unification]({{base_path}}/guides/customer-data/concepts/profile-unification/#tolerant-matching) and [Manage unification rules]({{base_path}}/guides/customer-data/profile-unification/manage-unification-rules/). To find profiles without changing them, see [Search profiles]({{base_path}}/guides/customer-data/profiles/search-profiles/).

{% endif %}
