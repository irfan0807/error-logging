import { S3Config, ErrorPayload } from './types';
import { debugLog, safeStringify, generateId } from './utils';

/**
 * S3 Transport for uploading errors directly to AWS S3
 */
export class S3Transport {
  private config: S3Config;
  private debug: boolean;
  private maxRetries: number;

  constructor(config: S3Config, debug: boolean = false, maxRetries: number = 3) {
    this.config = config;
    this.debug = debug;
    this.maxRetries = maxRetries;
  }

  /**
   * Upload a single error payload to S3
   */
  async upload(payload: ErrorPayload): Promise<boolean> {
    if (this.config.presignedUrl) {
      return this.uploadToPresignedUrl(payload, this.config.presignedUrl);
    } else if (this.config.bucket && this.config.accessKeyId && this.config.secretAccessKey) {
      return this.uploadWithCredentials(payload);
    } else {
      debugLog(this.debug, 'S3 configuration incomplete: either presignedUrl or bucket+credentials required');
      return false;
    }
  }

  /**
   * Upload multiple error payloads to S3
   */
  async uploadBatch(payloads: ErrorPayload[]): Promise<boolean> {
    if (payloads.length === 0) {
      return true;
    }

    const batchPayload = {
      errors: payloads,
      batchId: generateId(),
      timestamp: new Date().toISOString(),
    };

    if (this.config.presignedUrl) {
      return this.uploadToPresignedUrl(batchPayload, this.config.presignedUrl);
    } else if (this.config.bucket && this.config.accessKeyId && this.config.secretAccessKey) {
      return this.uploadBatchWithCredentials(batchPayload);
    } else {
      debugLog(this.debug, 'S3 configuration incomplete');
      return false;
    }
  }

  /**
   * Upload using a presigned URL
   */
  private async uploadToPresignedUrl(data: any, presignedUrl: string, retryCount: number = 0): Promise<boolean> {
    debugLog(this.debug, 'Uploading to S3 using presigned URL');

    try {
      const response = await fetch(presignedUrl, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
        },
        body: safeStringify(data),
      });

      if (response.ok) {
        debugLog(this.debug, 'Successfully uploaded to S3');
        return true;
      } else {
        debugLog(this.debug, `Failed to upload to S3: ${response.status} ${response.statusText}`);
        
        if (retryCount < this.maxRetries) {
          const delay = Math.min(1000 * Math.pow(2, retryCount), 10000);
          await new Promise(resolve => setTimeout(resolve, delay));
          return this.uploadToPresignedUrl(data, presignedUrl, retryCount + 1);
        }
        return false;
      }
    } catch (error) {
      debugLog(this.debug, 'Error uploading to S3:', error);
      
      if (retryCount < this.maxRetries) {
        const delay = Math.min(1000 * Math.pow(2, retryCount), 10000);
        await new Promise(resolve => setTimeout(resolve, delay));
        return this.uploadToPresignedUrl(data, presignedUrl, retryCount + 1);
      }
      return false;
    }
  }

  /**
   * Upload using AWS credentials (simplified version - in production use AWS SDK)
   * Note: This is a basic implementation. For production, consider using AWS SDK.
   */
  private async uploadWithCredentials(payload: ErrorPayload): Promise<boolean> {
    debugLog(this.debug, 'S3 upload with credentials requires AWS SDK for proper signing');
    debugLog(this.debug, 'Please use presignedUrl or implement AWS SDK integration');
    
    // This is a placeholder. In a real implementation, you would:
    // 1. Install @aws-sdk/client-s3
    // 2. Use S3Client to upload the object with proper authentication
    // 3. Handle the signing process correctly
    
    const key = this.generateS3Key(payload);
    debugLog(this.debug, `Would upload to s3://${this.config.bucket}/${key}`);
    
    return false;
  }

  /**
   * Upload batch with AWS credentials
   */
  private async uploadBatchWithCredentials(_batchPayload: any): Promise<boolean> {
    debugLog(this.debug, 'Batch S3 upload with credentials requires AWS SDK');
    return false;
  }

  /**
   * Generate S3 key for the error payload
   */
  private generateS3Key(payload: ErrorPayload): string {
    const prefix = this.config.keyPrefix || 'error-logs/';
    const date = new Date(payload.timestamp);
    const year = date.getUTCFullYear();
    const month = ('0' + (date.getUTCMonth() + 1)).slice(-2);
    const day = ('0' + date.getUTCDate()).slice(-2);
    const id = generateId();
    
    return `${prefix}${year}/${month}/${day}/${payload.appName}-${id}.json`;
  }
}
