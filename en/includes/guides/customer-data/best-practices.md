{% if product_name == "WSO2 Identity Platform" or (product_name == "WSO2 Identity Server" and is_version > "7.2.0") %}
{% set cd_name = "Customer Data Directory" %}

# Customer data best practices

Follow these practices to keep profiles accurate, and to keep values that you don't trust from unifying a temporary profile into a user's profile. Apply them before you create unification rules and before you give applications access to the {{ cd_name }}.

## Decide which attributes to trust

The {{ cd_name }} doesn't mark an attribute as verified. Your organization administrator decides which attributes to trust. Base that decision on who writes the values:

- An application with the `internal_cds_profile_create` or `internal_cds_profile_update` scope can write identity attributes, such as an email address, to a temporary profile. {{ product_name }} doesn't verify these values.
- After a profile belongs to a user, applications can't change its identity attributes. Only {{ product_name }} updates them. But when a temporary profile merges into the user's profile, its identity attributes fill the attributes that the user's profile has no value for. Those values come from the application that wrote the temporary profile.

Trust an attribute only when its values on temporary profiles come from applications that you control.

## Limit the applications that write profiles

- Grant the `internal_cds_profile_create` and `internal_cds_profile_update` scopes only to backend applications that you trust. See [Get an access token]({{base_path}}/guides/customer-data/get-started/set-up-api-access/#get-an-access-token).
- Link a temporary profile to a user with the user's ID after the user signs in, instead of relying on a unification rule. See [Link a temporary profile to a user]({{base_path}}/guides/customer-data/concepts/profiles/#link-a-temporary-profile-to-a-user).

## Choose when profiles unify automatically

By default, a single **Exact** rule that agrees unifies a temporary profile into a user's profile without review. The defaults also apply when the settings of the organization can't be read. See [Configure matching confidence]({{base_path}}/guides/customer-data/profile-unification/configure-matching-confidence).

- Unify profiles automatically only with **Exact** rules on attributes that you trust.
- If an **Exact** rule compares an attribute that applications write, select **Always require administrator approval**. An administrator then confirms each match.
- Don't rely on clearing **Automatically unify exact-rule matches** for this. An exact match on an attribute that identifies a person, such as an email address, still scores 1.00 and unifies automatically. Only other rules can hold the pair back, for example a different date of birth. See [How rules are evaluated]({{base_path}}/guides/customer-data/concepts/profile-unification/#how-rules-are-evaluated).
- Resolve the pending matches before you switch from **Always require administrator approval** back to automatic unification. When a profile in a pending match unifies with another profile, the {{ cd_name }} cancels the match and evaluates the pair again with the current settings. With automatic unification on, the pair can then unify without review.

## Base rules on values that identify one person

A value that more than 100 profiles in the organization share isn't used to find matching profiles, for any rule. This behavior is by design: a shared value doesn't identify one person. See [How rules are evaluated]({{base_path}}/guides/customer-data/concepts/profile-unification/#how-rules-are-evaluated).

- Create rules on attributes that hold one person's value, such as a personal email address.
- Don't rely on values that many profiles share, such as a team mailbox or an office phone number.
- To join a temporary profile to a user, link it through the user ID. The user ID match doesn't depend on rule values, so the 100-profile limit doesn't apply to it.

{% if product_name == "WSO2 Identity Server" %}

## Use a production database

The {{ cd_name }} starts on an inbuilt SQLite database, which isn't recommended for production. Configure a supported database before you go live.
{% endif %}

## Related

- [Profile unification]({{base_path}}/guides/customer-data/concepts/profile-unification)
- [Manage unification rules]({{base_path}}/guides/customer-data/profile-unification/manage-unification-rules)
- [Configure matching confidence]({{base_path}}/guides/customer-data/profile-unification/configure-matching-confidence)
- [Review profile matches]({{base_path}}/guides/customer-data/profile-unification/review-profile-matches)
{% endif %}
