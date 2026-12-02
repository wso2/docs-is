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

## Use an external bot detection service

You can connect {{product_name}} to an external bot detection decision service. The service then decides whether a protected page needs reCAPTCHA, and it checks every reCAPTCHA token in place of {{product_name}}'s own check with Google. {{product_name}} still renders the reCAPTCHA widget.

- Before a protected sign-in, registration or recovery page, {{product_name}} asks the service once per login session or flow. The service answers `allow` (no captcha), `captcha` (show reCAPTCHA) or `block` (show an access denied page).
- When a page showed reCAPTCHA, {{product_name}} sends the token to the service on submit. The service checks it with Google using its own secret and answers `allow` or `block`.
- Every other reCAPTCHA check, such as password recovery, self-registration and the recovery REST API, asks the service whether the token is valid.

The organization's bot detection settings in the Console still decide which flows are protected.

### Configure the decision service

Add the following to the `deployment.toml` file in the `<IS_HOME>/repository/conf/` directory, then restart the server. The `[recaptcha]` configuration must also be in place.

```toml
[bot_detection]
enabled = true
provider = "http"
on_error = "captcha"
on_verify_error = "block"
correlation_header = "X-Correlation-ID"
send_username = false

[bot_detection.http]
url = "https://<decision-service>/bot/assess"
verify_url = "https://<decision-service>/bot/captcha-result"
validate_url = "https://<decision-service>/bot/captcha-validate"
api_key = "$secret{bot_detection_api_key}"
timeout_ms = 1000
```

| Property | Description |
| --- | --- |
| `enabled` | Turns the decision service on. When `[bot_detection]` is not configured, reCAPTCHA works as before. |
| `provider` | The decision provider to use. `http` is the built-in provider that calls the URLs below. |
| `on_error` | What to do when a decision can't be obtained (timeout, error or unknown answer): `captcha` (default), `allow` or `block`. |
| `on_verify_error` | What to do when a token check fails: `block` (default) rejects the submit, `allow` lets it through. |
| `correlation_header` | Request header whose value is sent to the service as the correlation ID. |
| `send_username` | Whether to send the username when it is already known. Default `false`. |
| `url` | Endpoint that decides before a protected page. |
| `verify_url` | Endpoint that checks the token of a session that received a decision. Without it, {{product_name}} checks tokens with Google. |
| `validate_url` | Endpoint that checks any other token. Without it, {{product_name}} checks tokens with Google. |
| `api_key` | API key sent in the `X-API-Key` header. Store it as a [secure vault]({{base_path}}/deploy/security/encrypt-passwords-with-cipher-tool/) secret. |
| `timeout_ms` | Timeout for each call, in milliseconds. Default `1000`. |

The URLs must use HTTPS. Plain HTTP is accepted only for `localhost`, for local testing. Responses larger than 64 KB are treated as failed calls.

### Decision service contract

{{product_name}} sends `POST` requests with a JSON body to the three endpoints.

| Endpoint | Request body | Response |
| --- | --- | --- |
| `url` | `sessionId`, `ip`, `userAgent`, `path`, `app`, `username`, `correlationId`, `flowType` (`LOGIN`, `REGISTRATION`, ...), `tenant` | `{"action": "allow" \| "captcha" \| "block", "ref": "<reference>"}` |
| `verify_url` | The same fields, plus `ref` from the decision and `captchaToken` | `{"action": "allow" \| "block"}` |
| `validate_url` | The client fields and `captchaToken`; no session or `ref` | `{"valid": true \| false}` |

An unknown `action` in a decision is treated as `captcha`. Any other answer to a token check is treated as a failed check.

### Turn off the login captcha for an application

To turn off the login captcha for one application, call `skipLoginCaptcha(context)` in the application's [conditional authentication script]({{base_path}}/references/conditional-auth/api-reference/#skip-login-captcha) before the first step. The sign-in page then shows no reCAPTCHA, and the decision service isn't asked. This applies to sign-in only, with or without an external decision service.

```js
var onLoginRequest = function (context) {
    skipLoginCaptcha(context);
    executeStep(1);
};
```

{% endif %}
