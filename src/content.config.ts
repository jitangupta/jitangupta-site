import { glob } from 'astro/loaders';
import { defineCollection, z } from 'astro:content';
import { toIsoDateTime } from './utils/isoDateTime';

const isoDateTime = z.union([z.string(), z.date()]).transform((value, ctx) => {
    try {
        return toIsoDateTime(value);
    } catch (error) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: (error as Error).message });
        return z.NEVER;
    }
});

const writing = defineCollection({
    loader: glob({ base: './src/content/writing', pattern: '**/*.{md,mdx}' }),
    // Type-check frontmatter using a schema
    schema: z.object({
        title: z.string(),
        titleTag: z.string().optional(),
        seoTitle: z.string().optional(),
        seoDescription: z.string().optional(),
        description: z.string(),
        pubDate: z.coerce.date(),
        updatedDate: z.coerce.date().optional(),
        heroImage: z.string().optional(),
        articleTag: z.string().optional(),
        previousArticle: z.string().optional(),
        nextArticle: z.string().optional(),
        headings: z.array(z.object({
            depth: z.number(),
            text: z.string(),
        })).optional(),
        draft: z.boolean().optional(),
        targetQuery: z.string().optional(),
        faq: z.array(z.object({
            question: z.string(),
            answer: z.string(),
        })).optional(),
        videos: z.array(z.object({
            youtubeId: z.string(),
            name: z.string(),
            description: z.string().optional(),
            uploadDate: isoDateTime.optional(),
        })).optional(),
    }),
});

const caseStudies = defineCollection({
    loader: glob({ base: './src/content/caseStudies', pattern: '**/*.{md,mdx}' }),
    // Type-check frontmatter using a schema
    schema: z.object({
        title: z.string(),
        pageTitle: z.string(),
        seoTitle: z.string(),
        seoDescription: z.string().optional(),
        summary: z.string().optional(),
        description: z.string(),
        pubDate: z.coerce.date(),
        updatedDate: z.coerce.date().optional(),
        heroImage: z.string().optional(),
        articleTag: z.string().optional(),
        previousArticle: z.string().optional(),
        nextArticle: z.string().optional(),
        headings: z.array(z.object({
            depth: z.number(),
            text: z.string(),
        })).optional(),
        draft: z.boolean().optional(),
        testimonial: z.string().optional(),
        testimonialAuthor: z.string().optional(),
        testimonialAuthorTitle: z.string().optional(),
        testimonialAuthorCompany: z.string().optional(),
        testimonialAuthorImage: z.string().optional(),
        stats: z.array(z.object({
            percentage: z.string(),
            description: z.string(),
        })).optional(),
        aiBridge: z.string().optional(),
        fitCheck: z.boolean().optional(),
        fitFacts: z.string().optional(),
    }).refine((data) => !data.fitCheck || data.fitFacts, {
        message: 'fitFacts is required when fitCheck is true',
        path: ['fitFacts'],
    }),
});

export const collections = { writing, caseStudies };
