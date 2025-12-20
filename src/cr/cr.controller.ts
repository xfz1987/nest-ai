import { Body, Controller, Logger, Post } from '@nestjs/common';
import { CrService } from './cr.service';

export interface GitHubPRWebhookPayload {
  action: string;
  number: number;
  pull_request: {
    number: number;
    html_url: string;
    title: string;
    user: {
      login: string;
    };
    head: {
      ref: string;
      sha: string;
    };
    base: {
      ref: string;
    };
  };
  repository: {
    name: string;
    full_name: string;
    owner: {
      login: string;
    };
  };
}

@Controller('cr')
export class CrController {
  private readonly logger = new Logger(CrController.name);

  constructor(private readonly crService: CrService) {}

  @Post('webhook')
  async handleWebhook(@Body() payload: GitHubPRWebhookPayload) {
    this.logger.log(
      `Received webhook: ${payload.action} for PR #${payload.number}`,
    );

    // Only process opened and synchronize events (new PR or new commits)
    if (!['opened', 'synchronize', 'reopened'].includes(payload.action)) {
      this.logger.log(`Ignoring action: ${payload.action}`);
      return { message: 'Event ignored' };
    }

    const { repository, pull_request } = payload;

    try {
      const result = await this.crService.reviewPullRequest({
        owner: repository.owner.login,
        repo: repository.name,
        prNumber: pull_request.number,
      });

      return {
        message: 'Code review completed',
        success: result.success,
        reviewId: result.reviewId,
      };
    } catch (error) {
      this.logger.error('Failed to process webhook:', error);
      throw error;
    }
  }

  @Post('review')
  async triggerReview(
    @Body()
    body: {
      owner: string;
      repo: string;
      prNumber: number;
    },
  ) {
    this.logger.log(
      `Manual review trigger for PR #${body.prNumber} in ${body.owner}/${body.repo}`,
    );

    const result = await this.crService.reviewPullRequest(body);

    return {
      message: 'Code review completed',
      success: result.success,
      reviewId: result.reviewId,
      error: result.error,
    };
  }
}
