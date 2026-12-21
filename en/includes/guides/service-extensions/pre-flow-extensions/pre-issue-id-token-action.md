# Pre-issue ID token action

The pre-issue ID token action in {{product_name}} lets you execute custom logic before issuing an ID token.

{{product_name}} triggers this action during the OAuth2/OIDC token issuance process. You can change the ID token claims or add checks before issuing the ID token using the action.

You can use this functionality to:

- Add, change, or remove audience values.
- Change or remove user attributes incorporated into the ID token.
- Add custom claims. You can use string, number, boolean, string type array, and custom object.
- Update the validity period of the ID token.

When your external service modifies the ID token, {{product_name}} applies the changes before issuing the token to the client.

!!! note
    Currently, this action applies only at the root organization level.
{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.3.0") %}
    <p>In the token flow, it supports the grant types of <code>authorization code</code>, <code>password</code>, <code>refresh token</code>, <code>organization switch</code>, <code>device code</code>, and <code>token exchange</code>. For token exchange, see [Use the action with token exchange](#use-the-action-with-token-exchange).</p>
{% if product_name == "WSO2 Identity Platform" %}
    <p>Token exchange triggers the action in organizations created on or after January 7, 2027. If your organization was created before that date and you need this, contact {{ product_name }} support through the [WSO2 cloud support portal](https://cloud-support.wso2.com/){:target="_blank"}.</p>
{% endif %}
{% else %}
    <p>In the token flow, it supports the grant types of <code>authorization code</code>, <code>password</code>, <code>refresh token</code>, <code>organization switch</code>, and <code>device code</code>.</p>
{% endif %}
    <p>In the OIDC hybrid flow, it supports the response types of <code>code id_token token</code>, and <code>code id_token</code>.</p>

## How pre-issue id token action works

Configure a pre-issue ID token action with your external service endpoint.
{{product_name}} calls your service and waits for a response before the system issues an ID token.
Upon receiving the response, {{product_name}} applies any modifications to the ID token as specified in the response and then continues with the flow.

=== "v1.x"
    {% include "./action-versions/pre-issue-id-token-action-v1.x.md" %}

{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.3.0") %}

## Use the action with token exchange

When a [token exchange]({{base_path}}/guides/authentication/configure-token-exchange/) request (`urn:ietf:params:oauth:grant-type:token-exchange`) returns an ID token, {{product_name}} can trigger the pre-issue ID token action for it. Token exchange returns an ID token when the granted scopes include `openid`. Your external service can then change the ID token the same way it changes ID tokens of other grant types, for example, by adding custom claims.

{% endif %}
