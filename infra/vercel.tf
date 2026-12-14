resource "aws_iam_user" "vercel" {
  name = "playlistfox-vercel"

  lifecycle {
    ignore_changes = [tags]
  }
}

data "aws_iam_policy_document" "vercel" {
  statement {
    actions   = ["sqs:SendMessage"]
    resources = [aws_sqs_queue.cover_art.arn]
  }

  statement {
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.cover_art.arn}/previews/*"]
  }

  # Applying a cover copies it from previews/ to covers/. CopyObject needs
  # GetObject on the source (above) and PutObject on the destination.
  statement {
    actions   = ["s3:PutObject"]
    resources = ["${aws_s3_bucket.cover_art.arn}/covers/*"]
  }

  statement {
    actions   = ["s3:ListBucket"]
    resources = [aws_s3_bucket.cover_art.arn]
    condition {
      test     = "StringLike"
      variable = "s3:prefix"
      values   = ["previews/*"]
    }
  }
}

resource "aws_iam_user_policy" "vercel" {
  user   = aws_iam_user.vercel.name
  policy = data.aws_iam_policy_document.vercel.json
}