import { describe, it, expect } from 'vitest';
import {
    sortByNewest,
    formatPostedDate,
    getLocationGroup,
    getDepartments,
    getLocationGroups,
    filterJobs,
    parseFilterParams,
    buildFilterParams,
} from './jobs';
import type { Job } from '../types/job';

function makeJob(slug: string, postedDate: string): Job {
    return {
        slug,
        title: `Role ${slug}`,
        department: 'Technology',
        location: 'Remote',
        type: 'Full-time',
        remote: true,
        postedDate,
        summary: 'A role.',
    };
}

describe('sortByNewest', () => {
    it('orders jobs by posted date, newest first', () => {
        const jobs = [
            makeJob('a', '2027-01-01'),
            makeJob('b', '2027-03-15'),
            makeJob('c', '2027-02-10'),
        ];
        expect(sortByNewest(jobs).map((j) => j.slug)).toEqual(['b', 'c', 'a']);
    });

    it('does not mutate the input array', () => {
        const jobs = [makeJob('a', '2027-01-01'), makeJob('b', '2027-03-15')];
        const original = jobs.map((j) => j.slug);
        sortByNewest(jobs);
        expect(jobs.map((j) => j.slug)).toEqual(original);
    });
});

describe('formatPostedDate', () => {
    it('formats an ISO date as a readable string', () => {
        expect(formatPostedDate('2027-01-05')).toBe('January 5, 2027');
    });

    it('returns the raw value when the date is unparseable', () => {
        expect(formatPostedDate('not-a-date')).toBe('not-a-date');
    });
});

/**
 * Build a job with a specific department and location for filter tests.
 *
 * @param slug - The job slug.
 * @param department - The job department.
 * @param location - The job location string.
 * @returns A complete `Job` fixture.
 */
function makeLocatedJob(slug: string, department: string, location: string): Job {
    return { ...makeJob(slug, '2027-01-01'), department, location };
}

/** Jobs spanning several departments, countries and a remote role. */
const filterJobsFixture: Job[] = [
    makeLocatedJob('a', 'Technology', 'Woodinville, WA, USA'),
    makeLocatedJob('b', 'Technology', 'London, United Kingdom'),
    makeLocatedJob('c', 'Finance', 'Dallas, TX, USA'),
    makeLocatedJob('d', 'Sales', 'Remote (US & Canada)'),
];
/** A filter selection that restricts nothing. */
const noFilters = { departments: [], locationGroups: [] };

describe('getLocationGroup', () => {
    it('uses the last segment as the country', () => {
        expect(getLocationGroup('Woodinville, WA, USA')).toBe('USA');
        expect(getLocationGroup('Amsterdam, Netherlands')).toBe('Netherlands');
    });

    it('groups remote locations under Remote', () => {
        expect(getLocationGroup('Remote (US & Canada)')).toBe('Remote');
    });
});

describe('filter options', () => {
    it('returns unique sorted departments and location groups', () => {
        expect(getDepartments(filterJobsFixture)).toEqual(['Finance', 'Sales', 'Technology']);
        expect(getLocationGroups(filterJobsFixture)).toEqual([
            'Remote',
            'United Kingdom',
            'USA',
        ]);
    });
});

describe('filterJobs', () => {
    /**
     * Filter the fixture and return only the slugs.
     *
     * @param filters - The filters to apply.
     * @returns Slugs of the matching jobs.
     */
    const slugs = (filters: Parameters<typeof filterJobs>[1]): string[] =>
        filterJobs(filterJobsFixture, filters).map((job) => job.slug);

    it('filters by department only', () => {
        expect(slugs({ ...noFilters, departments: ['Technology'] })).toEqual(['a', 'b']);
    });

    it('filters by location group only', () => {
        expect(slugs({ ...noFilters, locationGroups: ['USA'] })).toEqual(['a', 'c']);
    });

    it('combines filters with AND', () => {
        expect(slugs({ departments: ['Technology'], locationGroups: ['USA'] })).toEqual(['a']);
    });

    it('matches any value within one filter', () => {
        expect(slugs({ ...noFilters, departments: ['Finance', 'Sales'] })).toEqual(['c', 'd']);
    });

    it('returns every job when filters are reset', () => {
        expect(slugs(noFilters)).toEqual(['a', 'b', 'c', 'd']);
    });

    it('returns an empty list when nothing matches', () => {
        expect(slugs({ departments: ['Finance'], locationGroups: ['Remote'] })).toEqual([]);
    });
});

describe('filter query parameters', () => {
    it('round-trips filters', () => {
        const filters = { departments: ['Finance', 'Sales'], locationGroups: ['USA'] };
        expect(parseFilterParams(buildFilterParams(filters))).toEqual(filters);
    });

    it('produces empty params for no filters', () => {
        expect(buildFilterParams(noFilters).toString()).toBe('');
    });
});
