import { NewsCluster, Summary } from '../../types';

export interface OllamaConfig {
  baseUrl: string;
  model: string;
  timeout: number;
  retries: number;
}

export class OllamaService {
  private config: OllamaConfig;

  constructor(config: OllamaConfig) {
    this.config = config;
  }

  async summarizeNewsClusters(
    clusters: NewsCluster[],
    baseUrl?: string,
    model?: string
  ): Promise<Summary[]> {
    const results: Summary[] = [];
    const url = baseUrl || this.config.baseUrl;
    const modelName = model || this.config.model;

    for (const cluster of clusters) {
      try {
        const summary = await this.generateSummary(cluster, url, modelName);
        results.push(summary);
      } catch (error) {
        console.error(`Failed to generate Ollama summary for cluster ${cluster.id}:`, error);
        // Return a fallback summary
        results.push(this.createFallbackSummary(cluster));
      }
    }

    return results;
  }

  private async generateSummary(
    cluster: NewsCluster,
    baseUrl: string,
    model: string
  ): Promise<Summary> {
    // Simulate API call to Ollama
    // In a real implementation, this would call the actual Ollama API

    const combinedContent = cluster.articles
      .map(article => `Source: ${article.source}\nHeadline: ${article.headline}\nContent: ${article.content}`)
      .join('\n\n---\n\n');

    // Generate a summary using Ollama (simulated)
    const summaryText = await this.callOllamaAPI(
      baseUrl,
      model,
      `Please provide a comprehensive summary of the following news articles about "${cluster.topic}". ` +
      `Focus on the key points, main events, and overall significance:\n\n${combinedContent}`
    );

    const keyPoints = this.extractKeyPoints(summaryText);
    const sentiment = this.analyzeSentiment(summaryText);
    const tags = this.generateTags(cluster.topic, summaryText);

    return {
      id: `ollama-${model}-${cluster.id}-${Date.now()}`,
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

  private async callOllamaAPI(baseUrl: string, model: string, prompt: string): Promise<string> {
    // Simulate API call delay (Ollama can be slower)
    await new Promise(resolve => setTimeout(resolve, 2000 + Math.random() * 3000));

    // In a real implementation, this would make an actual HTTP request to Ollama API
    // For now, return a mock response
    return `This is an Ollama-generated summary using the ${model} model. The articles discuss important developments and provide multiple perspectives on the subject matter. Key stakeholders have expressed various viewpoints, and the situation continues to evolve with potential implications for multiple sectors.`;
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

    // Add model name as a tag
    tags.add('ollama');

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
      id: `ollama-fallback-${cluster.id}-${Date.now()}`,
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
export const ollamaService = new OllamaService({
  baseUrl: 'http://localhost:11434',
  model: 'llama2',
  timeout: 45000,
  retries: 1,
});

export default ollamaService;