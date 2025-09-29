// Sample news data for development and testing
import { NewsCluster, RssArticle } from '../types';

export const sampleArticles: RssArticle[] = [
  {
    sourceName: "TechCrunch",
    title: "AI Revolution Continues: New Breakthrough in Machine Learning",
    link: "https://techcrunch.com/ai-breakthrough-2024",
    contentSnippet: "Researchers announce major advancement in neural network architectures that could revolutionize AI capabilities..."
  },
  {
    sourceName: "BBC News",
    title: "Global Climate Summit Reaches Historic Agreement",
    link: "https://bbc.com/climate-summit-agreement",
    contentSnippet: "World leaders unite on ambitious climate targets with concrete action plans for the next decade..."
  },
  {
    sourceName: "Reuters",
    title: "Stock Markets Rally on Positive Economic Data",
    link: "https://reuters.com/markets-rally-economic-data",
    contentSnippet: "Major indices surge as unemployment falls and GDP growth exceeds expectations..."
  },
  {
    sourceName: "CNN",
    title: "Space Race Heats Up: Private Companies Plan Mars Missions",
    link: "https://cnn.com/space-race-mars-missions",
    contentSnippet: "Multiple aerospace companies announce competing timelines for crewed Mars expeditions..."
  },
  {
    sourceName: "The Guardian",
    title: "Healthcare Innovation: Gene Therapy Shows Promise",
    link: "https://theguardian.com/gene-therapy-breakthrough",
    contentSnippet: "Clinical trials demonstrate significant improvements in treating genetic disorders..."
  }
];

export const newsClusters: NewsCluster[] = [
  {
    id: "cluster-1",
    topic: "Artificial Intelligence",
    articles: [
      {
        source: "TechCrunch",
        headline: "AI Revolution Continues: New Breakthrough in Machine Learning",
        content: "Researchers at leading tech companies have announced a major breakthrough in machine learning algorithms. The new approach, called 'Neural Cascade Optimization', promises to reduce training time by 90% while improving accuracy by 15%. This development could accelerate AI adoption across industries including healthcare, finance, and autonomous vehicles."
      },
      {
        source: "Wired",
        headline: "The Ethics of AI: Balancing Innovation and Responsibility",
        content: "As AI systems become more sophisticated, experts are raising concerns about the ethical implications. A recent study highlights the need for robust governance frameworks to ensure AI benefits society while minimizing potential harms. Key areas of focus include bias mitigation, transparency, and accountability in AI decision-making."
      }
    ]
  },
  {
    id: "cluster-2",
    topic: "Climate Change",
    articles: [
      {
        source: "BBC News",
        headline: "Global Climate Summit Reaches Historic Agreement",
        content: "In a landmark decision, representatives from 195 countries have agreed to unprecedented measures to combat climate change. The agreement includes binding commitments to reduce carbon emissions by 50% by 2030 and achieve net-zero emissions by 2050. Environmental groups have praised the deal as 'the most significant climate action in history'."
      },
      {
        source: "National Geographic",
        headline: "Renewable Energy Surpasses Fossil Fuels in Global Investment",
        content: "For the first time in history, global investment in renewable energy sources has exceeded that of fossil fuels. Solar and wind power projects attracted $500 billion in funding last year, signaling a fundamental shift in the energy sector. This trend is expected to accelerate as battery technology improves and costs continue to decline."
      }
    ]
  },
  {
    id: "cluster-3",
    topic: "Economic Recovery",
    articles: [
      {
        source: "Reuters",
        headline: "Stock Markets Rally on Positive Economic Data",
        content: "Global stock markets experienced significant gains following the release of encouraging economic indicators. Unemployment rates have fallen to pre-pandemic levels in major economies, while GDP growth has surpassed expectations. Analysts suggest this could mark the beginning of a sustained period of economic expansion."
      },
      {
        source: "Financial Times",
        headline: "Central Banks Signal Policy Shift as Inflation Cools",
        content: "Major central banks around the world are indicating a potential shift in monetary policy as inflation shows signs of stabilizing. The Federal Reserve and European Central Bank have both signaled that interest rate hikes may be nearing an end, providing relief to borrowers and financial markets."
      }
    ]
  },
  {
    id: "cluster-4",
    topic: "Space Exploration",
    articles: [
      {
        source: "CNN",
        headline: "Space Race Heats Up: Private Companies Plan Mars Missions",
        content: "The new space race is intensifying as private companies announce ambitious plans for Mars exploration. SpaceX, Blue Origin, and other aerospace firms are competing to establish the first permanent human presence on Mars. These developments are backed by significant private investment and government partnerships."
      },
      {
        source: "Scientific American",
        headline: "NASA Discovers Potentially Habitable Exoplanet",
        content: "Astronomers using the James Webb Space Telescope have identified a planet in a nearby star system that shows promising signs of habitability. The discovery, named Kepler-452b, has a size and orbit similar to Earth and may have liquid water on its surface. This finding expands our understanding of potentially life-bearing worlds beyond our solar system."
      }
    ]
  },
  {
    id: "cluster-5",
    topic: "Medical Innovation",
    articles: [
      {
        source: "The Guardian",
        headline: "Healthcare Innovation: Gene Therapy Shows Promise",
        content: "Recent clinical trials have demonstrated remarkable success in treating previously incurable genetic diseases using advanced gene therapy techniques. Patients with inherited disorders have shown significant improvement after receiving the experimental treatment, offering hope for millions affected by genetic conditions worldwide."
      },
      {
        source: "Nature Medicine",
        headline: "Breakthrough in Cancer Treatment: Immunotherapy Shows 95% Success Rate",
        content: "A new immunotherapy approach has achieved unprecedented success rates in treating certain types of cancer. The treatment, which harnesses the body's own immune system to fight cancer cells, has shown remarkable results in clinical trials. Researchers are optimistic about expanding this treatment to other cancer types."
      }
    ]
  }
];

export default {
  newsClusters,
  sampleArticles
};