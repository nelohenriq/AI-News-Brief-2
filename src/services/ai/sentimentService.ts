import { NewsCluster, Summary } from '@/types';

export interface EmotionScore {
  emotion: string;
  score: number;
  confidence: number;
}

export interface AdvancedSentiment {
  primary: 'Positive' | 'Negative' | 'Neutral';
  secondary?: 'Positive' | 'Negative' | 'Neutral';
  intensity: number; // 0-1 scale
  emotions: EmotionScore[];
  psychologicalTone: {
    urgency: number; // How urgent the content feels
    certainty: number; // How certain/definite the language is
    formality: number; // How formal vs casual the language is
    objectivity: number; // How objective vs subjective
  };
  linguisticMarkers: {
    positiveWords: string[];
    negativeWords: string[];
    intensifiers: string[];
    hedgeWords: string[];
    actionVerbs: string[];
  };
  contextualFactors: {
    topicSensitivity: number; // How sensitive the topic is
    sourceCredibility: number; // Perceived credibility of sources
    temporalRelevance: number; // How current/relevant the information is
  };
  overallScore: number; // -1 to 1 scale
}

export interface SentimentAnalysisResult {
  summary: Summary;
  advancedSentiment: AdvancedSentiment;
  analysisMetadata: {
    processingTime: number;
    modelVersion: string;
    confidence: number;
    warnings?: string[];
  };
}

export class SentimentService {
  private static readonly EMOTIONS = [
    'joy', 'sadness', 'anger', 'fear', 'surprise', 'disgust',
    'anticipation', 'trust', 'love', 'anxiety', 'excitement',
    'disappointment', 'hope', 'pride', 'guilt', 'shame'
  ];

  private static readonly SENTIMENT_WORDS = {
    positive: [
      'excellent', 'amazing', 'wonderful', 'fantastic', 'great', 'good',
      'positive', 'success', 'achievement', 'progress', 'improvement',
      'benefit', 'advantage', 'opportunity', 'breakthrough', 'innovation',
      'triumph', 'victory', 'win', 'gain', 'profit', 'growth'
    ],
    negative: [
      'terrible', 'awful', 'horrible', 'bad', 'worst', 'negative',
      'failure', 'problem', 'issue', 'crisis', 'disaster', 'catastrophe',
      'loss', 'decline', 'fall', 'drop', 'decrease', 'damage', 'harm',
      'threat', 'danger', 'risk', 'concern', 'worry', 'fear'
    ],
    intensifiers: [
      'extremely', 'very', 'highly', 'incredibly', 'absolutely',
      'completely', 'totally', 'utterly', 'severely', 'critically'
    ],
    hedgeWords: [
      'possibly', 'maybe', 'perhaps', 'allegedly', 'reportedly',
      'according to', 'sources say', 'it appears', 'seemingly'
    ]
  };

  async analyzeSentiment(
    summary: Summary,
    cluster?: NewsCluster
  ): Promise<SentimentAnalysisResult> {
    const startTime = Date.now();

    try {
      // Extract text for analysis
      const textToAnalyze = `${summary.title} ${summary.summary} ${summary.keyPoints.join(' ')}`;

      // Perform comprehensive sentiment analysis
      const basicSentiment = this.analyzeBasicSentiment(textToAnalyze);
      const emotions = this.detectEmotions(textToAnalyze);
      const psychologicalTone = this.analyzePsychologicalTone(textToAnalyze);
      const linguisticMarkers = this.extractLinguisticMarkers(textToAnalyze);
      const contextualFactors = cluster ? this.analyzeContextualFactors(cluster) : this.getDefaultContextualFactors();

      // Combine all factors into advanced sentiment
      const advancedSentiment = this.combineSentimentFactors(
        basicSentiment,
        emotions,
        psychologicalTone,
        linguisticMarkers,
        contextualFactors
      );

      const processingTime = Date.now() - startTime;

      return {
        summary,
        advancedSentiment,
        analysisMetadata: {
          processingTime,
          modelVersion: '1.0.0',
          confidence: this.calculateOverallConfidence(advancedSentiment, emotions),
          warnings: this.generateWarnings(advancedSentiment, emotions),
        },
      };
    } catch (error) {
      console.error('Sentiment analysis error:', error);

      // Return fallback sentiment analysis
      return {
        summary,
        advancedSentiment: this.createFallbackSentiment(),
        analysisMetadata: {
          processingTime: Date.now() - startTime,
          modelVersion: '1.0.0',
          confidence: 0,
          warnings: ['Sentiment analysis failed, using fallback'],
        },
      };
    }
  }

  private analyzeBasicSentiment(text: string): { sentiment: 'Positive' | 'Negative' | 'Neutral'; intensity: number } {
    const words = text.toLowerCase().split(/\s+/);
    const positiveCount = words.filter(word => SentimentService.SENTIMENT_WORDS.positive.includes(word)).length;
    const negativeCount = words.filter(word => SentimentService.SENTIMENT_WORDS.negative.includes(word)).length;

    const totalWords = words.length;
    const positiveRatio = positiveCount / totalWords;
    const negativeRatio = negativeCount / totalWords;

    let sentiment: 'Positive' | 'Negative' | 'Neutral';
    let intensity: number;

    if (positiveRatio > negativeRatio + 0.01) {
      sentiment = 'Positive';
      intensity = Math.min(1, positiveRatio * 10);
    } else if (negativeRatio > positiveRatio + 0.01) {
      sentiment = 'Negative';
      intensity = Math.min(1, negativeRatio * 10);
    } else {
      sentiment = 'Neutral';
      intensity = Math.max(positiveRatio, negativeRatio) * 5;
    }

    return { sentiment, intensity };
  }

  private detectEmotions(text: string): EmotionScore[] {
    const emotions: EmotionScore[] = [];
    const words = text.toLowerCase().split(/\s+/);

    // Simple emotion detection based on keyword matching
    // In a real implementation, this would use a more sophisticated NLP model
    const emotionKeywords = {
      joy: ['happy', 'pleased', 'delighted', 'excited', 'joyful', 'cheerful'],
      sadness: ['sad', 'unhappy', 'depressed', 'sorrowful', 'miserable', 'heartbroken'],
      anger: ['angry', 'furious', 'outraged', 'irate', 'livid', 'enraged'],
      fear: ['afraid', 'scared', 'terrified', 'frightened', 'anxious', 'worried'],
      surprise: ['surprised', 'shocked', 'amazed', 'astonished', 'stunned'],
      disgust: ['disgusted', 'repulsed', 'revolted', 'sickened', 'nauseated'],
      anticipation: ['expecting', 'anticipating', 'awaiting', 'hopeful', 'eager'],
      trust: ['trust', 'believe', 'confident', 'reliable', 'dependable'],
      love: ['love', 'adore', 'cherish', 'affectionate', 'fond'],
      anxiety: ['anxious', 'nervous', 'tense', 'uneasy', 'apprehensive'],
      excitement: ['excited', 'thrilled', 'enthusiastic', 'passionate', 'energetic'],
      disappointment: ['disappointed', 'let down', 'frustrated', 'dissatisfied'],
      hope: ['hope', 'optimistic', 'positive', 'encouraging', 'promising'],
      pride: ['proud', 'accomplished', 'satisfied', 'fulfilled', 'honored'],
      guilt: ['guilty', 'ashamed', 'remorseful', 'regretful', 'sorry'],
      shame: ['embarrassed', 'humiliated', 'mortified', 'disgraced']
    };

    Object.entries(emotionKeywords).forEach(([emotion, keywords]) => {
      const matches = words.filter(word => keywords.includes(word)).length;
      const score = Math.min(1, matches * 0.2); // Scale to 0-1

      if (score > 0.1) { // Only include emotions with significant presence
        emotions.push({
          emotion,
          score,
          confidence: Math.min(0.9, score + 0.1), // Base confidence on score
        });
      }
    });

    // Sort by score and return top emotions
    return emotions
      .sort((a, b) => b.score - a.score)
      .slice(0, 8);
  }

  private analyzePsychologicalTone(text: string): AdvancedSentiment['psychologicalTone'] {
    const words = text.toLowerCase().split(/\s+/);

    // Urgency indicators
    const urgencyWords = ['urgent', 'immediate', 'critical', 'emergency', 'pressing', 'now', 'quickly', 'fast'];
    const urgencyCount = words.filter(word => urgencyWords.includes(word)).length;

    // Certainty indicators
    const certaintyWords = ['definitely', 'certainly', 'absolutely', 'clearly', 'obviously', 'undoubtedly'];
    const uncertaintyWords = ['maybe', 'perhaps', 'possibly', 'allegedly', 'reportedly', 'supposedly'];
    const certaintyCount = words.filter(word => certaintyWords.includes(word)).length;
    const uncertaintyCount = words.filter(word => uncertaintyWords.includes(word)).length;

    // Formality indicators
    const formalWords = ['therefore', 'furthermore', 'consequently', 'moreover', 'additionally', 'whereas'];
    const casualWords = ['kinda', 'sorta', 'like', 'you know', 'stuff', 'things'];
    const formalCount = words.filter(word => formalWords.includes(word)).length;
    const casualCount = words.filter(word => casualWords.includes(word)).length;

    // Objectivity indicators
    const objectiveWords = ['data', 'research', 'study', 'analysis', 'evidence', 'statistics'];
    const subjectiveWords = ['feel', 'think', 'believe', 'opinion', 'perspective', 'viewpoint'];
    const objectiveCount = words.filter(word => objectiveWords.includes(word)).length;
    const subjectiveCount = words.filter(word => subjectiveWords.includes(word)).length;

    return {
      urgency: Math.min(1, urgencyCount * 0.3),
      certainty: Math.max(0, (certaintyCount * 0.2) - (uncertaintyCount * 0.1)),
      formality: Math.max(0, Math.min(1, (formalCount * 0.2) - (casualCount * 0.1))),
      objectivity: Math.max(0, Math.min(1, (objectiveCount * 0.15) - (subjectiveCount * 0.1))),
    };
  }

  private extractLinguisticMarkers(text: string): AdvancedSentiment['linguisticMarkers'] {
    const words = text.toLowerCase().split(/\s+/);

    return {
      positiveWords: words.filter(word => SentimentService.SENTIMENT_WORDS.positive.includes(word)),
      negativeWords: words.filter(word => SentimentService.SENTIMENT_WORDS.negative.includes(word)),
      intensifiers: words.filter(word => SentimentService.SENTIMENT_WORDS.intensifiers.includes(word)),
      hedgeWords: words.filter(word => SentimentService.SENTIMENT_WORDS.hedgeWords.includes(word)),
      actionVerbs: this.extractActionVerbs(text),
    };
  }

  private extractActionVerbs(text: string): string[] {
    // Simple action verb extraction (in a real implementation, this would use NLP)
    const actionVerbs = [
      'achieve', 'build', 'create', 'develop', 'establish', 'form', 'generate',
      'implement', 'launch', 'produce', 'start', 'begin', 'continue', 'expand',
      'destroy', 'damage', 'eliminate', 'reduce', 'stop', 'end', 'fail'
    ];

    const words = text.toLowerCase().split(/\s+/);
    return words.filter(word => actionVerbs.includes(word));
  }

  private analyzeContextualFactors(cluster: NewsCluster): AdvancedSentiment['contextualFactors'] {
    // Analyze topic sensitivity
    const sensitiveTopics = ['death', 'violence', 'war', 'disaster', 'crisis', 'scandal', 'corruption'];
    const topicText = cluster.topic.toLowerCase();
    const topicSensitivity = sensitiveTopics.reduce((score, topic) => {
      return topicText.includes(topic) ? score + 0.3 : score;
    }, 0);

    // Analyze source credibility (simplified)
    const credibleSources = ['bbc', 'reuters', 'associated press', 'new york times', 'washington post'];
    const sourceCredibility = cluster.articles.reduce((score, article) => {
      const sourceLower = article.source.toLowerCase();
      return credibleSources.some(credible => sourceLower.includes(credible)) ? score + 0.2 : score;
    }, 0) / cluster.articles.length;

    // Analyze temporal relevance (simplified)
    const recentIndicators = ['today', 'yesterday', 'recently', 'latest', 'new', 'breaking'];
    const contentText = cluster.articles.map(a => a.content).join(' ').toLowerCase();
    const temporalRelevance = recentIndicators.reduce((score, indicator) => {
      return contentText.includes(indicator) ? score + 0.2 : score;
    }, 0.5); // Base relevance

    return {
      topicSensitivity: Math.min(1, topicSensitivity),
      sourceCredibility: Math.min(1, sourceCredibility),
      temporalRelevance: Math.min(1, temporalRelevance),
    };
  }

  private getDefaultContextualFactors(): AdvancedSentiment['contextualFactors'] {
    return {
      topicSensitivity: 0.5,
      sourceCredibility: 0.5,
      temporalRelevance: 0.5,
    };
  }

  private combineSentimentFactors(
    basicSentiment: { sentiment: 'Positive' | 'Negative' | 'Neutral'; intensity: number },
    emotions: EmotionScore[],
    psychologicalTone: AdvancedSentiment['psychologicalTone'],
    linguisticMarkers: AdvancedSentiment['linguisticMarkers'],
    contextualFactors: AdvancedSentiment['contextualFactors']
  ): AdvancedSentiment {
    // Calculate overall score (-1 to 1)
    let overallScore = 0;

    // Basic sentiment contribution
    switch (basicSentiment.sentiment) {
      case 'Positive':
        overallScore += basicSentiment.intensity * 0.6;
        break;
      case 'Negative':
        overallScore -= basicSentiment.intensity * 0.6;
        break;
      case 'Neutral':
        overallScore += (basicSentiment.intensity - 0.5) * 0.2;
        break;
    }

    // Emotion contribution
    const dominantEmotion = emotions[0];
    if (dominantEmotion) {
      const emotionPolarity = this.getEmotionPolarity(dominantEmotion.emotion);
      overallScore += (emotionPolarity * dominantEmotion.score * 0.3);
    }

    // Psychological tone contribution
    overallScore += (psychologicalTone.certainty - 0.5) * 0.2;
    overallScore += (psychologicalTone.objectivity - 0.5) * 0.1;

    // Contextual factors contribution
    overallScore += (contextualFactors.sourceCredibility - 0.5) * 0.2;
    overallScore += (contextualFactors.temporalRelevance - 0.5) * 0.1;

    // Linguistic markers contribution
    const intensifierEffect = linguisticMarkers.intensifiers.length * 0.05;
    const hedgeEffect = linguisticMarkers.hedgeWords.length * -0.05;
    overallScore += intensifierEffect + hedgeEffect;

    // Determine primary and secondary sentiment
    const { primary, secondary } = this.determineSentimentCategories(overallScore, basicSentiment);

    return {
      primary,
      secondary,
      intensity: Math.abs(overallScore),
      emotions,
      psychologicalTone,
      linguisticMarkers,
      contextualFactors,
      overallScore: Math.max(-1, Math.min(1, overallScore)),
    };
  }

  private getEmotionPolarity(emotion: string): number {
    const emotionPolarities = {
      joy: 0.8,
      sadness: -0.7,
      anger: -0.8,
      fear: -0.6,
      surprise: 0.2,
      disgust: -0.9,
      anticipation: 0.3,
      trust: 0.6,
      love: 0.9,
      anxiety: -0.5,
      excitement: 0.7,
      disappointment: -0.6,
      hope: 0.5,
      pride: 0.6,
      guilt: -0.4,
      shame: -0.7,
    };

    return emotionPolarities[emotion as keyof typeof emotionPolarities] || 0;
  }

  private determineSentimentCategories(
    overallScore: number,
    basicSentiment: { sentiment: 'Positive' | 'Negative' | 'Neutral'; intensity: number }
  ): { primary: 'Positive' | 'Negative' | 'Neutral'; secondary?: 'Positive' | 'Negative' | 'Neutral' } {
    const absScore = Math.abs(overallScore);

    if (absScore < 0.2) {
      return { primary: 'Neutral' };
    }

    const primary = overallScore > 0 ? 'Positive' : 'Negative';

    // Determine if there's a significant secondary sentiment
    let secondary: 'Positive' | 'Negative' | 'Neutral' | undefined;

    if (basicSentiment.intensity > 0.3 && basicSentiment.sentiment !== primary) {
      secondary = basicSentiment.sentiment;
    }

    return { primary, secondary };
  }

  private calculateOverallConfidence(sentiment: AdvancedSentiment, emotions: EmotionScore[]): number {
    // Base confidence on various factors
    let confidence = 0.5; // Base confidence

    // Higher confidence for stronger sentiments
    confidence += sentiment.intensity * 0.2;

    // Higher confidence when emotions are clear
    if (emotions.length > 0) {
      confidence += emotions[0].confidence * 0.2;
    }

    // Higher confidence for objective content
    confidence += sentiment.psychologicalTone.objectivity * 0.1;

    // Higher confidence for credible sources
    confidence += sentiment.contextualFactors.sourceCredibility * 0.1;

    return Math.min(0.95, confidence);
  }

  private generateWarnings(sentiment: AdvancedSentiment, emotions: EmotionScore[]): string[] {
    const warnings: string[] = [];

    // Warn about mixed sentiments
    if (sentiment.secondary && sentiment.intensity > 0.5) {
      warnings.push('Mixed sentiment detected - content may have conflicting tones');
    }

    // Warn about high emotional content
    const highEmotionContent = emotions.filter(e => e.score > 0.7);
    if (highEmotionContent.length > 0) {
      warnings.push('High emotional content detected - sentiment may be influenced by emotional language');
    }

    // Warn about low confidence
    if (sentiment.contextualFactors.sourceCredibility < 0.3) {
      warnings.push('Low source credibility may affect sentiment reliability');
    }

    // Warn about sensitive topics
    if (sentiment.contextualFactors.topicSensitivity > 0.7) {
      warnings.push('Sensitive topic detected - sentiment analysis may be nuanced');
    }

    return warnings;
  }

  private createFallbackSentiment(): AdvancedSentiment {
    return {
      primary: 'Neutral',
      intensity: 0,
      emotions: [],
      psychologicalTone: {
        urgency: 0,
        certainty: 0.5,
        formality: 0.5,
        objectivity: 0.5,
      },
      linguisticMarkers: {
        positiveWords: [],
        negativeWords: [],
        intensifiers: [],
        hedgeWords: [],
        actionVerbs: [],
      },
      contextualFactors: {
        topicSensitivity: 0.5,
        sourceCredibility: 0.5,
        temporalRelevance: 0.5,
      },
      overallScore: 0,
    };
  }

  // Batch sentiment analysis
  async analyzeMultipleSentiments(
    summaries: Summary[],
    clusters?: NewsCluster[]
  ): Promise<SentimentAnalysisResult[]> {
    const results: SentimentAnalysisResult[] = [];

    for (let i = 0; i < summaries.length; i++) {
      const summary = summaries[i];
      const cluster = clusters?.[i];

      try {
        const result = await this.analyzeSentiment(summary, cluster);
        results.push(result);
      } catch (error) {
        console.error(`Failed to analyze sentiment for summary ${summary.id}:`, error);

        // Add fallback result
        results.push({
          summary,
          advancedSentiment: this.createFallbackSentiment(),
          analysisMetadata: {
            processingTime: 0,
            modelVersion: '1.0.0',
            confidence: 0,
            warnings: ['Sentiment analysis failed'],
          },
        });
      }
    }

    return results;
  }

  // Sentiment comparison between summaries
  compareSentiments(sentimentA: AdvancedSentiment, sentimentB: AdvancedSentiment): {
    similarity: number;
    differences: string[];
    insights: string[];
  } {
    const similarity = this.calculateSentimentSimilarity(sentimentA, sentimentB);
    const differences = this.identifySentimentDifferences(sentimentA, sentimentB);
    const insights = this.generateComparisonInsights(sentimentA, sentimentB);

    return {
      similarity,
      differences,
      insights,
    };
  }

  private calculateSentimentSimilarity(sentimentA: AdvancedSentiment, sentimentB: AdvancedSentiment): number {
    let similarity = 0;

    // Primary sentiment match
    if (sentimentA.primary === sentimentB.primary) {
      similarity += 0.4;
    }

    // Overall score similarity
    const scoreDifference = Math.abs(sentimentA.overallScore - sentimentB.overallScore);
    similarity += Math.max(0, 0.3 - scoreDifference);

    // Emotion similarity
    const commonEmotions = sentimentA.emotions.filter(emotionA =>
      sentimentB.emotions.some(emotionB =>
        emotionB.emotion === emotionA.emotion && Math.abs(emotionB.score - emotionA.score) < 0.3
      )
    );
    similarity += (commonEmotions.length / Math.max(sentimentA.emotions.length, sentimentB.emotions.length)) * 0.3;

    return Math.min(1, similarity);
  }

  private identifySentimentDifferences(sentimentA: AdvancedSentiment, sentimentB: AdvancedSentiment): string[] {
    const differences: string[] = [];

    if (sentimentA.primary !== sentimentB.primary) {
      differences.push(`Primary sentiment differs: ${sentimentA.primary} vs ${sentimentB.primary}`);
    }

    if (Math.abs(sentimentA.overallScore - sentimentB.overallScore) > 0.5) {
      differences.push('Significant difference in overall sentiment intensity');
    }

    if (sentimentA.psychologicalTone.urgency !== sentimentB.psychologicalTone.urgency) {
      const urgencyDiff = Math.abs(sentimentA.psychologicalTone.urgency - sentimentB.psychologicalTone.urgency);
      if (urgencyDiff > 0.4) {
        differences.push('Different levels of urgency detected');
      }
    }

    return differences;
  }

  private generateComparisonInsights(sentimentA: AdvancedSentiment, sentimentB: AdvancedSentiment): string[] {
    const insights: string[] = [];

    // Analyze emotional differences
    const emotionDiff = this.compareEmotions(sentimentA.emotions, sentimentB.emotions);
    if (emotionDiff.length > 0) {
      insights.push(...emotionDiff);
    }

    // Analyze psychological tone differences
    if (Math.abs(sentimentA.psychologicalTone.certainty - sentimentB.psychologicalTone.certainty) > 0.3) {
      const moreCertain = sentimentA.psychologicalTone.certainty > sentimentB.psychologicalTone.certainty ? 'A' : 'B';
      insights.push(`Content ${moreCertain} shows higher certainty in language`);
    }

    return insights;
  }

  private compareEmotions(emotionsA: EmotionScore[], emotionsB: EmotionScore[]): string[] {
    const insights: string[] = [];

    const dominantA = emotionsA[0];
    const dominantB = emotionsB[0];

    if (dominantA && dominantB && dominantA.emotion !== dominantB.emotion) {
      insights.push(`Different dominant emotions: ${dominantA.emotion} vs ${dominantB.emotion}`);
    }

    return insights;
  }
}

// Create singleton instance
export const sentimentService = new SentimentService();

export default sentimentService;