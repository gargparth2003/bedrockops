# Optional reference infrastructure only. The public Vercel deployment does not use it.
# KMS and DynamoDB PITR have AWS charges. The explicit opt-in remains false by default.
resource "aws_kms_key" "bedrockops" {
  count                   = var.confirm_billable_reference_resources ? 1 : 0
  description             = "BedrockOps reference data encryption"
  deletion_window_in_days = 30
  enable_key_rotation     = true
}

resource "aws_dynamodb_table" "budgets" {
  count        = var.confirm_billable_reference_resources ? 1 : 0
  name         = "bedrockops-${var.environment}-budgets"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "application_id"
  attribute {
    name = "application_id"
    type = "S"
  }
  server_side_encryption {
    enabled     = true
    kms_key_arn = aws_kms_key.bedrockops[0].arn
  }
  point_in_time_recovery {
    enabled = true
  }
}

data "aws_iam_policy_document" "runtime" {
  count = var.confirm_billable_reference_resources ? 1 : 0
  statement {
    sid     = "InvokeExplicitModels"
    actions = ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"]
    # Bedrock model access is model/region specific; replace this bounded example allowlist before deployment.
    resources = [
      "arn:aws:bedrock:${var.aws_region}::foundation-model/deepseek.v3.2",
      "arn:aws:bedrock:${var.aws_region}::foundation-model/minimax.minimax-m2.1"
    ]
  }
  statement {
    actions   = ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem"]
    resources = [aws_dynamodb_table.budgets[0].arn]
  }
}

resource "aws_iam_policy" "runtime" {
  count  = var.confirm_billable_reference_resources ? 1 : 0
  name   = "bedrockops-${var.environment}-runtime"
  policy = data.aws_iam_policy_document.runtime[0].json
}
