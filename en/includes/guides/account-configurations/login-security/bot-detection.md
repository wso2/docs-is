# Bot detection

This guide explains how you can enable bot detection for your applications to mitigate abuse from bots and other automated attacks. {{product_name}} supports [reCAPTCHA](https://developers.google.com/recaptcha/){:target="_blank"}, a service provided by Google which can protect your applications from spam or other forms of internet abuse by distinguishing human requests from automated ones.

{% if product_name == "WSO2 Identity Platform" %}
{% else %}
{% include "../../../guides/fragments/bot-detection.md" %}
{% endif %}

## Enable reCAPTCHA from the Console

To enable bot detection, proceed with the following:

1. On the {{product_name}} Console, go to **Login & Registration** > **Login Security** > **Bot Detection**.
2. Toggle the switch on to activate reCAPTCHA for your organization.

![Bot Detection Configuration]({{base_path}}/assets/img/guides/account-configurations/bot-detection.png){: width="900" style="display: block; margin: 0;"}

!!! tip
    Bot detection enables reCAPTCHA for the following flows:
    <ul>
    <li>Single sign-on (SSO)</li>
    <li>Self-registration</li>
    <li>Password recovery</li>
    <li>Account recovery</li>
    </ul>

{% if product_name == "WSO2 Identity Server" and is_version > "7.3.0" %}

## Use a bot challenge service

You can connect {{product_name}} to an external bot challenge service. The service decides whether a protected page needs reCAPTCHA, and it checks every reCAPTCHA token in place of {{product_name}}'s own check with Google. {{product_name}} still renders the reCAPTCHA widget.

- Before a protected sign-in, registration or recovery page, {{product_name}} asks the service once per login session or flow. The service answers allow (no captcha), captcha (show reCAPTCHA) or block (show an access denied page).
- When a page showed reCAPTCHA, {{product_name}} sends the token to the service on submit. The service checks it with Google using its own secret and accepts or rejects it.
- Every other reCAPTCHA check, such as password recovery, self-registration and the recovery REST API, also sends the token to the service.

The Bot Detection switch above still decides which flows are protected. When it is off, {{product_name}} doesn't call the service.

### Allow bot challenge services on the server

Add the following to the `deployment.toml` file in the `<IS_HOME>/repository/conf/` directory, then restart the server. The `[recaptcha]` configuration must also be in place.

```toml
[bot_detection]
enabled = true
allowed_hosts = "bot.example.com"
max_timeout_ms = 3000
retry_count = 0
correlation_header = "X-Correlation-ID"
```

| Property | Description |
| --- | --- |
| `enabled` | Lets organizations configure a bot challenge service. When `[bot_detection]` is not configured, reCAPTCHA works as before. |
| `allowed_hosts` | Comma-separated hosts that an organization's service may use. An endpoint on any other host is refused, so with this empty, no organization can use a service. |
| `max_timeout_ms` | The longest timeout an organization can set, in milliseconds. Default `3000`. |
| `retry_count` | Retries after a connection failure or an HTTP 5xx response. Default `0`. |
| `correlation_header` | Request header whose value is sent to the service as the request ID. Default `X-Correlation-ID`. |

### Configure the challenge service for an organization

1. On the {{product_name}} Console, go to **Login & Registration** > **Login Security** > **Bot Detection**.
2. Under **Challenge service**, select **Use a challenge service** and fill in the following:

    | Field | Description |
    | --- | --- |
    | **Endpoint URL** | HTTPS URL of the challenge service, on a host allowed in the server configuration. |
    | **Authentication** | **None**, **Basic**, **Bearer token** or **API key**. Basic needs a username and password, a bearer token needs the token, and an API key needs the header name and the key. |
    | **Forwarded request headers** | Comma-separated request headers sent to the service, such as `x-correlation-id`. |
    | **Timeout (ms)** | Time to wait for each call. Default `1000`, capped by `max_timeout_ms`. |
    | **Send the username** | Include the username when it is already known. Off by default. |
    | **Allow when a decision fails** | When the service can't be reached or doesn't answer, let the user through. Off by default, which shows reCAPTCHA. |
    | **Allow when a token check fails** | When a token can't be checked, accept the submit. Off by default, which rejects it. |

3. Click **Update**.

!!! warning
    Users who can view the organization's login security settings through the API can read the authentication secret.

### Challenge service contract

{{product_name}} sends `POST` requests with a JSON body to the endpoint. The `eventType` is `CHALLENGE_DECISION` before a protected page, and `CHALLENGE_VERIFICATION` when a reCAPTCHA token is submitted.

```json
{
  "requestId": "<correlation ID>",
  "eventType": "CHALLENGE_DECISION",
  "event": {
    "tenant": {"id": "-1234", "name": "carbon.super"},
    "application": {"id": "<application ID>", "name": "<application name>"},
    "flow": {"type": "LOGIN", "id": "<session or flow ID>"},
    "request": {
      "clientIp": "<client IP>",
      "userAgent": "<User-Agent>",
      "path": "<request path>",
      "additionalHeaders": [{"name": "x-correlation-id", "value": ["<value>"]}]
    }
  }
}
```

A `CHALLENGE_VERIFICATION` request also carries `"captcha": {"token": "<reCAPTCHA token>", "reference": "<reference from the decision>"}`. A token checked outside a decided session, for example during password recovery, has no `reference`. When **Send the username** is on, requests include `"user": {"username": "<username>"}` once it is known.

| Response | `CHALLENGE_DECISION` | `CHALLENGE_VERIFICATION` |
| --- | --- | --- |
| `{"actionStatus": "SUCCESS", "data": {"decision": "ALLOW", "reference": "<reference>"}}` | No reCAPTCHA | Token accepted (`data` isn't needed) |
| `{"actionStatus": "SUCCESS", "data": {"decision": "CAPTCHA", "reference": "<reference>"}}` | Show reCAPTCHA | Not applicable |
| `{"actionStatus": "FAILED", "failureReason": "<reason>", "failureDescription": "<description>"}` | Block: show an access denied page | Token rejected |
| `{"actionStatus": "ERROR", "errorMessage": "<message>"}`, a timeout, an HTTP error, or an invalid body | The **Allow when a decision fails** setting applies | The **Allow when a token check fails** setting applies |

An unknown `decision` is treated as `CAPTCHA`. Responses larger than 64 KB are treated as failures.

### Turn off the login captcha for an application

To turn off the login captcha for one application, call `skipLoginCaptcha(context)` in the application's [conditional authentication script]({{base_path}}/references/conditional-auth/api-reference/#skip-login-captcha) before the first step. The sign-in page then shows no reCAPTCHA, and the challenge service isn't asked. This applies to sign-in only, with or without a challenge service.

```js
var onLoginRequest = function (context) {
    skipLoginCaptcha(context);
    executeStep(1);
};
```

{% endif %}
