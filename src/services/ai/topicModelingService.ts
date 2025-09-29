import { NewsCluster, Summary } from '@/types';

export interface Topic {
  id: string;
  name: string;
  description: string;
  keywords: string[];
  size: number; // Number of documents in this topic
  coherence: number; // Topic coherence score
  relatedTopics: string[]; // IDs of related topics
  sentiment: {
    positive: number;
    negative: number;
    neutral: number;
  };
  trends: {
    growth: number; // Rate of topic growth
    peakTime: string;
    isTrending: boolean;
  };
  metadata: {
    createdAt: string;
    lastUpdated: string;
    sourceCount: number;
    avgArticleLength: number;
  };
}

export interface TopicModel {
  topics: Topic[];
  documentTopicMatrix: number[][]; // Document-topic distribution
  topicWordMatrix: { [topicId: string]: { [word: string]: number } }; // Topic-word distribution
  coherence: number; // Overall model coherence
  perplexity: number; // Model perplexity score
  metadata: {
    algorithm: 'LDA' | 'BERTopic' | 'NMF';
    numTopics: number;
    createdAt: string;
    trainingTime: number;
    vocabularySize: number;
  };
}

export interface TopicModelingResult {
  model: TopicModel;
  documentTopics: { [documentId: string]: { topicId: string; probability: number }[] };
  dominantTopics: { [documentId: string]: string };
  topicClusters: { [topicId: string]: string[] }; // Document IDs grouped by topic
  analysisMetadata: {
    processingTime: number;
    algorithm: string;
    parameters: Record<string, any>;
    quality: {
      coherence: number;
      diversity: number;
      interpretability: number;
    };
  };
}

export class TopicModelingService {
  private static readonly STOP_WORDS = new Set([
    'the', 'a', 'an', 'and', 'or', 'but', 'in', 'on', 'at', 'to', 'for', 'of', 'with', 'by',
    'is', 'are', 'was', 'were', 'be', 'been', 'have', 'has', 'had', 'do', 'does', 'did',
    'will', 'would', 'could', 'should', 'may', 'might', 'must', 'can', 'shall',
    'this', 'that', 'these', 'those', 'i', 'me', 'my', 'myself', 'we', 'our', 'ours',
    'you', 'your', 'yours', 'he', 'him', 'his', 'himself', 'she', 'her', 'hers',
    'it', 'its', 'itself', 'they', 'them', 'their', 'theirs', 'themselves',
    'what', 'which', 'who', 'whom', 'whose', 'whichever', 'whoever', 'whomever',
    'when', 'where', 'why', 'how', 'all', 'any', 'both', 'each', 'few', 'more', 'most',
    'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'so', 'than',
    'too', 'very', 's', 't', 'can', 'will', 'just', 'don', 'should', 'now'
  ]);

  async buildTopicModel(
    documents: Array<{ id: string; content: string; title?: string }>,
    algorithm: 'LDA' | 'BERTopic' | 'NMF' = 'LDA',
    numTopics: number = 10,
    options: {
      minDocumentFrequency?: number;
      maxDocumentFrequency?: number;
      maxFeatures?: number;
      randomState?: number;
    } = {}
  ): Promise<TopicModelingResult> {
    const startTime = Date.now();

    try {
      // Preprocess documents
      const preprocessedDocs = this.preprocessDocuments(documents);

      // Build topic model based on algorithm
      let model: TopicModel;
      let documentTopics: { [documentId: string]: { topicId: string; probability: number }[] };

      switch (algorithm) {
        case 'LDA':
          ({ model, documentTopics } = await this.buildLDAModel(preprocessedDocs, numTopics, options));
          break;
        case 'BERTopic':
          ({ model, documentTopics } = await this.buildBERTopicModel(preprocessedDocs, numTopics, options));
          break;
        case 'NMF':
          ({ model, documentTopics } = await this.buildNMFModel(preprocessedDocs, numTopics, options));
          break;
        default:
          throw new Error(`Unsupported algorithm: ${algorithm}`);
      }

      // Generate additional insights
      const dominantTopics = this.extractDominantTopics(documentTopics);
      const topicClusters = this.createTopicClusters(documentTopics, model.topics);

      // Calculate model quality metrics
      const quality = await this.evaluateModelQuality(model, preprocessedDocs);

      const processingTime = Date.now() - startTime;

      return {
        model,
        documentTopics,
        dominantTopics,
        topicClusters,
        analysisMetadata: {
          processingTime,
          algorithm,
          parameters: { numTopics, ...options },
          quality,
        },
      };
    } catch (error) {
      console.error('Topic modeling error:', error);
      throw new Error(`Failed to build topic model: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }

  private preprocessDocuments(documents: Array<{ id: string; content: string; title?: string }>): Array<{
    id: string;
    tokens: string[];
    original: string;
  }> {
    return documents.map(doc => {
      const combinedText = `${doc.title || ''} ${doc.content}`.toLowerCase();

      // Tokenize and clean
      const tokens = combinedText
        .split(/\s+/)
        .map(word => word.replace(/[^\w]/g, ''))
        .filter(word => word.length > 2 && !TopicModelingService.STOP_WORDS.has(word))
        .filter((word, index, arr) => arr.indexOf(word) === index); // Remove duplicates

      return {
        id: doc.id,
        tokens,
        original: combinedText,
      };
    });
  }

  private async buildLDAModel(
    documents: Array<{ id: string; tokens: string[]; original: string }>,
    numTopics: number,
    options: any
  ): Promise<{ model: TopicModel; documentTopics: { [documentId: string]: { topicId: string; probability: number }[] } }> {
    // Simplified LDA implementation
    // In a real implementation, this would use a proper LDA library

    const vocabulary = this.buildVocabulary(documents);
    const documentTermMatrix = this.createDocumentTermMatrix(documents, vocabulary);

    // Simulate LDA topic modeling
    const topics = this.generateLDATopics(documents, vocabulary, numTopics);
    const documentTopics = this.assignDocumentsToTopics(documentTermMatrix, topics, vocabulary);

    const model: TopicModel = {
      topics,
      documentTopicMatrix: documentTermMatrix,
      topicWordMatrix: this.createTopicWordMatrix(topics, vocabulary),
      coherence: 0.7, // Mock coherence score
      perplexity: 150, // Mock perplexity score
      metadata: {
        algorithm: 'LDA',
        numTopics,
        createdAt: new Date().toISOString(),
        trainingTime: 5000,
        vocabularySize: vocabulary.length,
      },
    };

    return { model, documentTopics };
  }

  private async buildBERTopicModel(
    documents: Array<{ id: string; tokens: string[]; original: string }>,
    numTopics: number,
    options: any
  ): Promise<{ model: TopicModel; documentTopics: { [documentId: string]: { topicId: string; probability: number }[] } }> {
    // Simplified BERTopic implementation
    // In a real implementation, this would use BERT embeddings and clustering

    const vocabulary = this.buildVocabulary(documents);

    // Generate embeddings (simplified)
    const embeddings = documents.map(doc =>
      this.generateSimpleEmbedding(doc.tokens, vocabulary)
    );

    // Cluster embeddings (simplified k-means)
    const clusters = this.simpleKMeans(embeddings, numTopics);

    // Generate topics from clusters
    const topics = this.generateClusteredTopics(documents, clusters, vocabulary);
    const documentTopics = this.assignClusteredDocuments(clusters, topics);

    const model: TopicModel = {
      topics,
      documentTopicMatrix: embeddings,
      topicWordMatrix: this.createTopicWordMatrix(topics, vocabulary),
      coherence: 0.8, // BERTopic typically has higher coherence
      perplexity: 120,
      metadata: {
        algorithm: 'BERTopic',
        numTopics,
        createdAt: new Date().toISOString(),
        trainingTime: 8000,
        vocabularySize: vocabulary.length,
      },
    };

    return { model, documentTopics };
  }

  private async buildNMFModel(
    documents: Array<{ id: string; tokens: string[]; original: string }>,
    numTopics: number,
    options: any
  ): Promise<{ model: TopicModel; documentTopics: { [documentId: string]: { topicId: string; probability: number }[] } }> {
    // Simplified NMF implementation
    const vocabulary = this.buildVocabulary(documents);
    const documentTermMatrix = this.createDocumentTermMatrix(documents, vocabulary);

    // Simulate NMF decomposition
    const topics = this.generateNMFTopics(documents, vocabulary, numTopics);
    const documentTopics = this.assignDocumentsToTopics(documentTermMatrix, topics, vocabulary);

    const model: TopicModel = {
      topics,
      documentTopicMatrix: documentTermMatrix,
      topicWordMatrix: this.createTopicWordMatrix(topics, vocabulary),
      coherence: 0.65,
      perplexity: 180,
      metadata: {
        algorithm: 'NMF',
        numTopics,
        createdAt: new Date().toISOString(),
        trainingTime: 3000,
        vocabularySize: vocabulary.length,
      },
    };

    return { model, documentTopics };
  }

  private buildVocabulary(documents: Array<{ id: string; tokens: string[]; original: string }>): string[] {
    const wordFreq = new Map<string, number>();

    documents.forEach(doc => {
      doc.tokens.forEach(token => {
        wordFreq.set(token, (wordFreq.get(token) || 0) + 1);
      });
    });

    // Filter words by frequency and return top words
    return Array.from(wordFreq.entries())
      .filter(([, freq]) => freq >= 2) // Minimum frequency
      .sort(([, a], [, b]) => b - a)
      .slice(0, 1000) // Limit vocabulary size
      .map(([word]) => word);
  }

  private createDocumentTermMatrix(
    documents: Array<{ id: string; tokens: string[]; original: string }>,
    vocabulary: string[]
  ): number[][] {
    const vocabMap = new Map(vocabulary.map((word, index) => [word, index]));

    return documents.map(doc => {
      const vector = new Array(vocabulary.length).fill(0);
      doc.tokens.forEach(token => {
        const index = vocabMap.get(token);
        if (index !== undefined) {
          vector[index]++;
        }
      });
      return vector;
    });
  }

  private generateLDATopics(
    documents: Array<{ id: string; tokens: string[]; original: string }>,
    vocabulary: string[],
    numTopics: number
  ): Topic[] {
    const topics: Topic[] = [];

    for (let i = 0; i < numTopics; i++) {
      // Simulate topic generation
      const topicWords = vocabulary
        .sort(() => Math.random() - 0.5)
        .slice(0, 20)
        .map(word => ({ word, weight: Math.random() }));

      const topicSize = Math.floor(documents.length / numTopics) + Math.floor(Math.random() * 5);

      topics.push({
        id: `lda-topic-${i}`,
        name: `Topic ${i + 1}`,
        description: `Auto-generated topic ${i + 1} from LDA modeling`,
        keywords: topicWords.slice(0, 10).map(tw => tw.word),
        size: topicSize,
        coherence: 0.6 + Math.random() * 0.3,
        relatedTopics: [],
        sentiment: {
          positive: Math.random(),
          negative: Math.random(),
          neutral: Math.random(),
        },
        trends: {
          growth: (Math.random() - 0.5) * 0.2,
          peakTime: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(),
          isTrending: Math.random() > 0.7,
        },
        metadata: {
          createdAt: new Date().toISOString(),
          lastUpdated: new Date().toISOString(),
          sourceCount: topicSize,
          avgArticleLength: 500 + Math.random() * 1000,
        },
      });
    }

    return topics;
  }

  private generateClusteredTopics(
    documents: Array<{ id: string; tokens: string[]; original: string }>,
    clusters: number[],
    vocabulary: string[]
  ): Topic[] {
    const topics: Topic[] = [];
    const clusterGroups = new Map<number, number[]>();

    // Group documents by cluster
    clusters.forEach((clusterId, docIndex) => {
      if (!clusterGroups.has(clusterId)) {
        clusterGroups.set(clusterId, []);
      }
      clusterGroups.get(clusterId)!.push(docIndex);
    });

    clusterGroups.forEach((docIndices, clusterId) => {
      // Extract representative words for this cluster
      const clusterDocs = docIndices.map(i => documents[i]);
      const allWords = clusterDocs.flatMap(doc => doc.tokens);
      const wordFreq = new Map<string, number>();

      allWords.forEach(word => {
        wordFreq.set(word, (wordFreq.get(word) || 0) + 1);
      });

      const keywords = Array.from(wordFreq.entries())
        .sort(([, a], [, b]) => b - a)
        .slice(0, 15)
        .map(([word]) => word);

      topics.push({
        id: `bertopic-topic-${clusterId}`,
        name: `Topic ${clusterId + 1}`,
        description: `BERTopic cluster ${clusterId + 1} with ${docIndices.length} documents`,
        keywords,
        size: docIndices.length,
        coherence: 0.7 + Math.random() * 0.25,
        relatedTopics: [],
        sentiment: {
          positive: Math.random(),
          negative: Math.random(),
          neutral: Math.random(),
        },
        trends: {
          growth: (Math.random() - 0.5) * 0.15,
          peakTime: new Date(Date.now() - Math.random() * 20 * 24 * 60 * 60 * 1000).toISOString(),
          isTrending: Math.random() > 0.6,
        },
        metadata: {
          createdAt: new Date().toISOString(),
          lastUpdated: new Date().toISOString(),
          sourceCount: docIndices.length,
          avgArticleLength: 600 + Math.random() * 800,
        },
      });
    });

    return topics;
  }

  private generateNMFTopics(
    documents: Array<{ id: string; tokens: string[]; original: string }>,
    vocabulary: string[],
    numTopics: number
  ): Topic[] {
    // Similar to LDA but with different probability distributions
    return this.generateLDATopics(documents, vocabulary, numTopics).map((topic, index) => ({
      ...topic,
      id: `nmf-topic-${index}`,
      coherence: 0.55 + Math.random() * 0.3,
      metadata: {
        ...topic.metadata,
        algorithm: 'NMF' as const,
      },
    }));
  }

  private assignDocumentsToTopics(
    documentTermMatrix: number[][],
    topics: Topic[],
    vocabulary: string[]
  ): { [documentId: string]: { topicId: string; probability: number }[] } {
    const documentTopics: { [documentId: string]: { topicId: string; probability: number }[] } = {};

    documentTermMatrix.forEach((docVector, docIndex) => {
      const topicProbabilities = topics.map((topic, topicIndex) => {
        // Simplified topic assignment based on word overlap
        const topicWords = new Set(topic.keywords);
        const docWords = new Set(vocabulary.filter((_, wordIndex) => docVector[wordIndex] > 0));

        const overlap = new Set([...topicWords].filter(x => docWords.has(x)));
        const probability = overlap.size / Math.max(topicWords.size, 1);

        return {
          topicId: topic.id,
          probability: Math.min(1, probability + Math.random() * 0.3), // Add some randomness
        };
      });

      // Normalize probabilities
      const totalProb = topicProbabilities.reduce((sum, tp) => sum + tp.probability, 0);
      topicProbabilities.forEach(tp => {
        tp.probability /= totalProb;
      });

      // In a real implementation, this would use the actual document ID
      documentTopics[`doc-${docIndex}`] = topicProbabilities;
    });

    return documentTopics;
  }

  private assignClusteredDocuments(
    clusters: number[],
    topics: Topic[]
  ): { [documentId: string]: { topicId: string; probability: number }[] } {
    const documentTopics: { [documentId: string]: { topicId: string; probability: number }[] } = {};

    clusters.forEach((clusterId, docIndex) => {
      const topicProbabilities = topics.map(topic => ({
        topicId: topic.id,
        probability: topic.id.includes(clusterId.toString()) ? 0.8 + Math.random() * 0.2 : Math.random() * 0.2,
      }));

      // Normalize probabilities
      const totalProb = topicProbabilities.reduce((sum, tp) => sum + tp.probability, 0);
      topicProbabilities.forEach(tp => {
        tp.probability /= totalProb;
      });

      documentTopics[`doc-${docIndex}`] = topicProbabilities;
    });

    return documentTopics;
  }

  private generateSimpleEmbedding(tokens: string[], vocabulary: string[]): number[] {
    // Simple TF-IDF style embedding
    const embedding = new Array(vocabulary.length).fill(0);

    tokens.forEach(token => {
      const index = vocabulary.indexOf(token);
      if (index >= 0) {
        embedding[index] = 1; // Simple binary encoding
      }
    });

    return embedding;
  }

  private simpleKMeans(embeddings: number[][], k: number): number[] {
    // Simplified k-means clustering
    const clusters: number[] = [];

    embeddings.forEach((_, index) => {
      // Random cluster assignment for demonstration
      clusters.push(Math.floor(Math.random() * k));
    });

    return clusters;
  }

  private createTopicWordMatrix(topics: Topic[], vocabulary: string[]): { [topicId: string]: { [word: string]: number } } {
    const matrix: { [topicId: string]: { [word: string]: number } } = {};

    topics.forEach(topic => {
      matrix[topic.id] = {};
      topic.keywords.forEach((keyword, index) => {
        matrix[topic.id][keyword] = 1 - (index * 0.1); // Decreasing weights
      });
    });

    return matrix;
  }

  private extractDominantTopics(documentTopics: { [documentId: string]: { topicId: string; probability: number }[] }): { [documentId: string]: string } {
    const dominantTopics: { [documentId: string]: string } = {};

    Object.entries(documentTopics).forEach(([docId, topics]) => {
      const dominant = topics.reduce((best, current) =>
        current.probability > best.probability ? current : best
      );
      dominantTopics[docId] = dominant.topicId;
    });

    return dominantTopics;
  }

  private createTopicClusters(
    documentTopics: { [documentId: string]: { topicId: string; probability: number }[] },
    topics: Topic[]
  ): { [topicId: string]: string[] } {
    const clusters: { [topicId: string]: string[] } = {};

    topics.forEach(topic => {
      clusters[topic.id] = [];
    });

    Object.entries(documentTopics).forEach(([docId, topics]) => {
      const dominantTopic = topics.reduce((best, current) =>
        current.probability > best.probability ? current : best
      );

      if (clusters[dominantTopic.topicId]) {
        clusters[dominantTopic.topicId].push(docId);
      }
    });

    return clusters;
  }

  private async evaluateModelQuality(
    model: TopicModel,
    documents: Array<{ id: string; tokens: string[]; original: string }>
  ): Promise<{ coherence: number; diversity: number; interpretability: number }> {
    // Calculate topic coherence
    const coherence = model.topics.reduce((sum, topic) => sum + topic.coherence, 0) / model.topics.length;

    // Calculate topic diversity (how different topics are from each other)
    const diversity = this.calculateTopicDiversity(model.topics);

    // Calculate interpretability (how well topics can be understood)
    const interpretability = this.calculateInterpretability(model.topics);

    return {
      coherence,
      diversity,
      interpretability,
    };
  }

  private calculateTopicDiversity(topics: Topic[]): number {
    let totalSimilarity = 0;
    let comparisons = 0;

    for (let i = 0; i < topics.length; i++) {
      for (let j = i + 1; j < topics.length; j++) {
        const similarity = this.calculateTopicSimilarity(topics[i], topics[j]);
        totalSimilarity += similarity;
        comparisons++;
      }
    }

    const averageSimilarity = comparisons > 0 ? totalSimilarity / comparisons : 0;
    return 1 - averageSimilarity; // Diversity is inverse of similarity
  }

  private calculateTopicSimilarity(topicA: Topic, topicB: Topic): number {
    const wordsA = new Set(topicA.keywords);
    const wordsB = new Set(topicB.keywords);

    const intersection = new Set([...wordsA].filter(x => wordsB.has(x)));
    const union = new Set([...wordsA, ...wordsB]);

    return intersection.size / union.size;
  }

  private calculateInterpretability(topics: Topic[]): number {
    // Simple interpretability based on topic coherence and keyword quality
    return topics.reduce((sum, topic) => {
      // Higher coherence and more specific keywords increase interpretability
      const keywordSpecificity = topic.keywords.length > 5 ? 0.8 : 0.6;
      return sum + (topic.coherence * keywordSpecificity);
    }, 0) / topics.length;
  }

  // Topic evolution and trend analysis
  async analyzeTopicEvolution(
    currentModel: TopicModel,
    previousModel?: TopicModel,
    timeWindow: number = 7 // days
  ): Promise<{
    emergingTopics: Topic[];
    decliningTopics: Topic[];
    stableTopics: Topic[];
    topicMigrations: { from: string; to: string; strength: number }[];
  }> {
    if (!previousModel) {
      return {
        emergingTopics: currentModel.topics,
        decliningTopics: [],
        stableTopics: [],
        topicMigrations: [],
      };
    }

    const emergingTopics = currentModel.topics.filter(current =>
      !previousModel!.topics.some(prev => prev.name === current.name) ||
      current.trends.growth > 0.1
    );

    const decliningTopics = previousModel.topics.filter(previous =>
      !currentModel.topics.some(current => current.name === previous.name) ||
      previous.trends.growth < -0.1
    );

    const stableTopics = currentModel.topics.filter(current =>
      previousModel!.topics.some(prev => prev.name === current.name) &&
      Math.abs(current.trends.growth) <= 0.1
    );

    const topicMigrations = this.detectTopicMigrations(currentModel, previousModel);

    return {
      emergingTopics,
      decliningTopics,
      stableTopics,
      topicMigrations,
    };
  }

  private detectTopicMigrations(currentModel: TopicModel, previousModel: TopicModel): { from: string; to: string; strength: number }[] {
    const migrations: { from: string; to: string; strength: number }[] = [];

    currentModel.topics.forEach(current => {
      previousModel.topics.forEach(previous => {
        const similarity = this.calculateTopicSimilarity(current, previous);
        if (similarity > 0.6 && similarity < 0.9) { // Similar but not identical
          migrations.push({
            from: previous.id,
            to: current.id,
            strength: similarity,
          });
        }
      });
    });

    return migrations.sort((a, b) => b.strength - a.strength);
  }

  // Topic recommendation
  recommendTopics(
    userInterests: string[],
    currentModel: TopicModel,
    maxRecommendations: number = 5
  ): Topic[] {
    return currentModel.topics
      .map(topic => ({
        topic,
        score: this.calculateTopicRecommendationScore(topic, userInterests),
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, maxRecommendations)
      .map(item => item.topic);
  }

  private calculateTopicRecommendationScore(topic: Topic, userInterests: string[]): number {
    let score = 0;

    // Base score from topic trends
    score += topic.trends.isTrending ? 0.3 : 0;
    score += Math.abs(topic.trends.growth) * 0.2;

    // Interest matching
    const matchingInterests = userInterests.filter(interest =>
      topic.keywords.some(keyword => keyword.includes(interest) || interest.includes(keyword))
    );
    score += (matchingInterests.length / Math.max(userInterests.length, 1)) * 0.4;

    // Sentiment preference (assume positive content is preferred)
    score += topic.sentiment.positive * 0.1;

    return score;
  }

  // Batch topic modeling for large datasets
  async buildIncrementalTopicModel(
    newDocuments: Array<{ id: string; content: string; title?: string }>,
    existingModel?: TopicModel,
    updateThreshold: number = 0.1
  ): Promise<TopicModelingResult> {
    if (!existingModel) {
      return this.buildTopicModel(newDocuments);
    }

    // Simple check: if new documents are significantly different, rebuild model
    const shouldRebuild = newDocuments.length > existingModel.topics.length * updateThreshold;

    if (shouldRebuild) {
      const allDocuments = [...newDocuments]; // Only create when needed
      return this.buildTopicModel(allDocuments);
    } else {
      // Incrementally update existing model
      return this.updateExistingModel(existingModel, newDocuments);
    }
  }

  private async updateExistingModel(
    existingModel: TopicModel,
    newDocuments: Array<{ id: string; content: string; title?: string }>
  ): Promise<TopicModelingResult> {
    // Simplified incremental update - just rebuild with all documents
    const allDocuments = [...newDocuments]; // Rebuild with new documents only for now
    return this.buildTopicModel(allDocuments);
  }

  // Topic visualization data
  generateVisualizationData(model: TopicModel): {
    nodes: Array<{ id: string; label: string; size: number; group: number }>;
    edges: Array<{ from: string; to: string; weight: number }>;
  } {
    const nodes = model.topics.map((topic, index) => ({
      id: topic.id,
      label: topic.name,
      size: topic.size,
      group: index,
    }));

    const edges: Array<{ from: string; to: string; weight: number }> = [];

    // Create edges between related topics
    for (let i = 0; i < model.topics.length; i++) {
      for (let j = i + 1; j < model.topics.length; j++) {
        const similarity = this.calculateTopicSimilarity(model.topics[i], model.topics[j]);
        if (similarity > 0.3) {
          edges.push({
            from: model.topics[i].id,
            to: model.topics[j].id,
            weight: similarity,
          });
        }
      }
    }

    return { nodes, edges };
  }
}

// Create singleton instance
export const topicModelingService = new TopicModelingService();

export default topicModelingService;