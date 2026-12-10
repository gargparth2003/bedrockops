# Optional reference infrastructure only. No resources are created until an operator runs apply.
resource "aws_kms_key" "bedrockops" {
  description             = "BedrockOps reference data encryption"
  deletion_window_in_days = 30
  enable_key_rotation     = true
}

resource "aws_dynamodb_table" "budgets" {
  name         = "bedrockops-${var.environment}-budgets"
  billing_mode = "PAY_PER_REQUEST"
  hash_key     = "application_id"
  attribute {
    name = "application_id"
    type = "S"
  }
  server_side_encryption {
    enabled     = true
    kms_key_arn = aws_kms_key.bedrockops.arn
  }
  point_in_time_recovery {
    enabled = true
  }
}

data "aws_iam_policy_document" "runtime" {
  statement {
    sid     = "InvokeExplicitModels"
    actions = ["bedrock:InvokeModel", "bedrock:InvokeModelWithResponseStream"]
    # Bedrock model access is model/region specific; replace this bounded example allowlist before deployment.
    resources = [
      "arn:aws:bedrock:${var.aws_region}::foundation-model/nvidia.nemotron-nano-9b-v2",
      "arn:aws:bedrock:${var.aws_region}::foundation-model/deepseek.v3.2"
    ]
  }
  statement {
    actions   = ["dynamodb:GetItem", "dynamodb:PutItem", "dynamodb:UpdateItem"]
    resources = [aws_dynamodb_table.budgets.arn]
  }
}

resource "aws_iam_policy" "runtime" {
  name   = "bedrockops-${var.environment}-runtime"
  policy = data.aws_iam_policy_document.runtime.json
}
