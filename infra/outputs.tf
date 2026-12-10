output "budget_table_name" {
  value = try(aws_dynamodb_table.budgets[0].name, null)
}
output "runtime_policy_arn" {
  value = try(aws_iam_policy.runtime[0].arn, null)
}
