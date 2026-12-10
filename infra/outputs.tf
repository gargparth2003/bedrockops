output "budget_table_name" {
  value = aws_dynamodb_table.budgets.name
}
output "runtime_policy_arn" {
  value = aws_iam_policy.runtime.arn
}
