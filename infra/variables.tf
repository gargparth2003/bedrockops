variable "aws_region" {
  type    = string
  default = "us-east-1"
}

variable "environment" {
  type    = string
  default = "reference"
}

variable "confirm_billable_reference_resources" {
  description = "Explicit opt-in required before this reference creates KMS, DynamoDB, or IAM resources. Validation and planning remain safe with the default false value."
  type        = bool
  default     = false
}
