# Serves applied playlist covers (covers/*) from the private bucket.
#
# The bucket stays private: Origin Access Control signs CloudFront's requests
# to S3, and the bucket policy below only lets this one distribution read
# covers/*. previews/* is never readable through CloudFront.

resource "aws_cloudfront_origin_access_control" "cover_art" {
  name                              = "playlistfox-cover-art"
  origin_access_control_origin_type = "s3"
  signing_behavior                  = "always"
  signing_protocol                  = "sigv4"
}

# AWS-managed policy: long TTLs, compression on. Covers never change in
# place (every key has a fresh UUID), so caching forever is safe.
data "aws_cloudfront_cache_policy" "caching_optimized" {
  name = "Managed-CachingOptimized"
}

resource "aws_cloudfront_distribution" "covers" {
  enabled         = true
  comment         = "PlaylistFox saved playlist covers"
  is_ipv6_enabled = true
  # North America and Europe edges only; the cheapest tier.
  price_class = "PriceClass_100"

  origin {
    domain_name              = aws_s3_bucket.cover_art.bucket_regional_domain_name
    origin_id                = "cover-art-s3"
    origin_access_control_id = aws_cloudfront_origin_access_control.cover_art.id
  }

  default_cache_behavior {
    target_origin_id       = "cover-art-s3"
    viewer_protocol_policy = "redirect-to-https"
    allowed_methods        = ["GET", "HEAD"]
    cached_methods         = ["GET", "HEAD"]
    cache_policy_id        = data.aws_cloudfront_cache_policy.caching_optimized.id
    compress               = true
  }

  restrictions {
    geo_restriction {
      restriction_type = "none"
    }
  }

  viewer_certificate {
    cloudfront_default_certificate = true
  }
}

data "aws_iam_policy_document" "cover_art_bucket" {
  statement {
    sid       = "CloudFrontReadsCovers"
    actions   = ["s3:GetObject"]
    resources = ["${aws_s3_bucket.cover_art.arn}/covers/*"]

    principals {
      type        = "Service"
      identifiers = ["cloudfront.amazonaws.com"]
    }

    # Only this distribution, not any CloudFront distribution in any account.
    condition {
      test     = "StringEquals"
      variable = "AWS:SourceArn"
      values   = [aws_cloudfront_distribution.covers.arn]
    }
  }
}

resource "aws_s3_bucket_policy" "cover_art" {
  bucket = aws_s3_bucket.cover_art.id
  policy = data.aws_iam_policy_document.cover_art_bucket.json
}
