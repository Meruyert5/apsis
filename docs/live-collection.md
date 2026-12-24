# Live IAM collection (read-only)

`apsis collect` is the optional live bridge for a real AWS account. The engine
itself still has no AWS SDK dependency; only this command needs boto3.

```bash
pip install -e ".[aws]"                # or: pip install boto3
apsis collect --dry-run                 # no boto3, no credentials, no network
apsis policy                            # the exact least-privilege policy
apsis collect -o account.json --profile audit --region us-east-1
apsis scan -s account.json
apsis sever -s account.json
```

## What it calls

Exactly one read-only IAM API, with `Marker` pagination:

| Service | Operation | Action | Scope |
| --- | --- | --- | --- |
| IAM | `GetAccountAuthorizationDetails` | `iam:GetAccountAuthorizationDetails` | account-wide; IAM does not support resource-level permissions for this call |

The matching IAM policy is in [`read-only-policy.json`](read-only-policy.json)
and is printed verbatim by `apsis policy`. It grants no write, mutation or
resource-reading permission.

`--dry-run` prints the API plan before any client is created. It never imports
boto3, reads credentials or opens a socket:

```text
apsis collect: dry run, no AWS calls made
  iam:GetAccountAuthorizationDetails    read-only, paginated by Marker
  least-privilege policy: apsis policy
  localstack: add --endpoint-url http://localhost:4566
```

## Profiles, regions and endpoints

- `--profile NAME` selects a boto3 profile; otherwise boto3's normal credential
  chain is used.
- `--region` is recorded in the scenario (IAM is global).
- `--endpoint-url URL` points the client at LocalStack or another
  AWS-compatible endpoint:

```bash
AWS_ACCESS_KEY_ID=test AWS_SECRET_ACCESS_KEY=test \
  apsis collect -o local.json --endpoint-url http://localhost:4566 --region us-east-1
```

The normal LocalStack endpoint environment variable (`AWS_ENDPOINT_URL`) also
works through boto3.

## What the imported scenario contains

The collector merges every page, de-duplicates managed policies by ARN, then
runs the same `aws_import.convert()` used by `apsis import --input`:

- users, groups and roles, with group membership and trust policies
- inline policies and default versions of attached managed policies
- `warnings` for things the model does not subtract:
  - permission boundaries on identities
  - trust policies that use `Condition` or `NotPrincipal`
  - attached managed policies missing from the export, or policies with no
    default version

`apsis scan` and `apsis check` print those warnings to stderr. They are written
into the JSON so an offline reviewer can see the same caveats.

## Limits you should know before trusting a clean result

- **IAM only.** The authorization-details API does not list Lambda functions,
  EC2 instances, ECS services, Glue endpoints or SageMaker notebooks. Edges
  that need those resources (for example `lambda_update_code` and
  `ssm_send_command`) need a resource overlay; PassRole edges that only need
  IAM permissions are still found.
- **Trust conditions are not evaluated.** A role whose trust policy has a
  `Condition` is included, and the warning names how many. Treat assume-role
  edges as candidates to verify.
- **Boundaries, SCPs, session policies and resource policies** outside the
  modelled resources are not subtracted. See [`ASSUMPTIONS.md`](ASSUMPTIONS.md).
- **Sensitive output.** `account.json` is a real account export. It is ignored
  by `.gitignore` patterns only when named like an authorization dump; treat any
  collected scenario as confidential and do not commit it.

The full model scope is in [`ASSUMPTIONS.md`](ASSUMPTIONS.md).
