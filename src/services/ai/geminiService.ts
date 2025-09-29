import { NewsCluster, Summary } from '../../types';

export interface GeminiConfig {
  apiKey: string;
  model: string;
  timeout: number;
  retries: number;
}

export class GeminiService {
  private config: GeminiConfig;

  constructor(config: GeminiConfig) {
    this.config = config;
  }

  async summarizeNewsClusters(clusters: NewsCluster[]): Promise<Summary[]> {
    const results: Summary[] = [];

    for (const cluster of clusters) {
      try {
        const summary = await this.generateSummary(cluster);
        results.push(summary);
      } catch (error) {
        console.error(`Failed to generate Gemini summary for cluster ${cluster.id}:`, error);
        // Return a fallback summary
        results.push(this.createFallbackSummary(cluster));
      }
    }

    return results;
  }

  private async generateSummary(cluster: NewsCluster): Promise<Summary> {
    // Simulate API call to Gemini
    // In a real implementation, this would call the actual Gemini API

    const combinedContent = cluster.articles
      .map(article => `Source: ${article.source}\nHeadline: ${article.headline}\nContent: ${article.content}`)
      .join('\n\n---\n\n');

    // Generate a summary using Gemini (simulated)
    const summaryText = await this.callGeminiAPI(
      `Please provide a comprehensive summary of the following news articles about "${cluster.topic}". ` +
      `Focus on the key points, main events, and overall significance:\n\n${combinedContent}`
    );

    const keyPoints = this.extractKeyPoints(summaryText);
    const sentiment = this.analyzeSentiment(summaryText);
    const tags = this.generateTags(cluster.topic, summaryText);

    return {
      id: `gemini-${cluster.id}-${Date.now()}`,
      generatedAt: new Date().toISOString(),
      topicId: cluster.id,
      title: `Summary of ${cluster.topic}`,
      summary: summaryText,
      tags,
      keyPoints,
      sentiment,
      sourceCount: cluster.articles.length,
    };
  }

  private async callGeminiAPI(prompt: string): Promise<string> {
    // Simulate API call delay
    await new Promise(resolve => setTimeout(resolve, 1000 + Math.random() * 2000));

    // In a real implementation, this would make an actual HTTP request to Gemini API
    // For now, return a mock response
    return `This is a Gemini-generated summary for the topic. The articles discuss important developments and provide multiple perspectives on the subject matter. Key stakeholders have expressed various viewpoints, and the situation continues to evolve with potential implications for multiple sectors.`;
  }

  private extractKeyPoints(text: string): string[] {
    // Simple key point extraction (in reality, this might use NLP)
    const sentences = text.split(/[.!?]+/).filter(s => s.trim().length > 10);
    return sentences.slice(0, 5).map(s => s.trim());
  }

  private analyzeSentiment(text: string): 'Positive' | 'Negative' | 'Neutral' {
    const positiveWords = ['good', 'excellent', 'positive', 'success', 'benefit', 'advantage', 'progress', 'improvement'];
    const negativeWords = ['bad', 'terrible', 'negative', 'failure', 'problem', 'issue', 'concern', 'worry'];

    const lowerText = text.toLowerCase();
    const positiveCount = positiveWords.filter(word => lowerText.includes(word)).length;
    const negativeCount = negativeWords.filter(word => lowerText.includes(word)).length;

    if (positiveCount > negativeCount) return 'Positive';
    if (negativeCount > positiveCount) return 'Negative';
    return 'Neutral';
  }

  private generateTags(topic: string, summary: string): string[] {
    const tags = new Set<string>();

    // Add topic-related tags
    tags.add(topic.toLowerCase().replace(/\s+/g, '-'));

    // Add some generic news tags
    tags.add('news');
    tags.add('summary');

    // Extract potential tags from summary
    const words = summary.toLowerCase().split(/\s+/);
    const importantWords = words.filter(word => word.length > 5);

    // Add a few important words as tags (limit to 3)
    importantWords.slice(0, 3).forEach(word => {
      if (!['about', 'which', 'there', 'their', 'would', 'could', 'should'].includes(word)) {
        tags.add(word);
      }
    });

    return Array.from(tags).slice(0, 8);
  }

  private createFallbackSummary(cluster: NewsCluster): Summary {
    return {
      id: `gemini-fallback-${cluster.id}-${Date.now()}`,
      generatedAt: new Date().toISOString(),
      topicId: cluster.id,
      title: `Summary of ${cluster.topic}`,
      summary: `Unable to generate AI summary for articles about ${cluster.topic}. This topic includes content from ${cluster.articles.length} sources.`,
      tags: ['news', 'fallback', 'summary-unavailable'],
      keyPoints: [
        `Topic: ${cluster.topic}`,
        `Sources: ${cluster.articles.length}`,
        'AI summarization temporarily unavailable'
      ],
      sentiment: 'Neutral',
      sourceCount: cluster.articles.length,
    };
  }
}

// Create default instance
export const geminiService = new GeminiService({
  apiKey: (globalThis as any).process?.env?.GEMINI_API_KEY || '',
  model: 'gemini-2.5-flash',
  timeout: 30000,
  retries: 2,
});

export default geminiService;