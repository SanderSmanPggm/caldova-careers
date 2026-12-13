/**
 * Pure, side-effect-free helpers for working with job postings.
 *
 * These operate on plain `Job[]` arrays (already loaded from the content
 * collection by the calling page) so they can be unit tested without the Astro
 * content runtime or a database.
 */
import type { Job, JobFilters } from '../types/job';

/** Return jobs sorted by posted date, newest first (does not mutate input). */
export function sortByNewest(jobs: Job[]): Job[] {
    return [...jobs].sort(
        (a, b) => new Date(b.postedDate).getTime() - new Date(a.postedDate).getTime(),
    );
}

/**
 * Format an ISO-8601 date as a human-readable posted date,
 * e.g. "January 5, 2027". Falls back to the raw value if unparseable.
 */
export function formatPostedDate(iso: string): string {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) {
        return iso;
    }
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        timeZone: 'UTC',
    });
}

/** The subset of `Job` fields that the filtering helpers read. */
type Filterable = Pick<Job, 'department' | 'location'>;

/**
 * Group a location by country/region: the last comma-separated segment
 * (e.g. "Woodinville, WA, USA" -> "USA"). Locations starting with "Remote"
 * group under "Remote".
 *
 * @param location - The raw location string from a job posting.
 * @returns The country/region label used by the location filter.
 */
export function getLocationGroup(location: string): string {
    const trimmed = location.trim();
    if (/^remote\b/i.test(trimmed)) {
        return 'Remote';
    }
    const segments = trimmed.split(',');
    return segments[segments.length - 1].trim();
}

/**
 * Collect the unique department names, sorted alphabetically.
 *
 * @param jobs - Jobs to read departments from.
 * @returns Sorted, de-duplicated department names.
 */
export function getDepartments(jobs: Filterable[]): string[] {
    return [...new Set(jobs.map((job) => job.department))].sort((a, b) => a.localeCompare(b));
}

/**
 * Collect the unique location groups (country/region), sorted alphabetically.
 *
 * @param jobs - Jobs to read locations from.
 * @returns Sorted, de-duplicated location groups.
 */
export function getLocationGroups(jobs: Filterable[]): string[] {
    return [...new Set(jobs.map((job) => getLocationGroup(job.location)))].sort((a, b) =>
        a.localeCompare(b),
    );
}

/**
 * Filter jobs: any selected department (OR) AND any selected location group
 * (OR). An empty selection does not restrict that dimension.
 *
 * @param jobs - Jobs to filter (not mutated).
 * @param filters - Selected departments and location groups.
 * @returns The jobs matching every non-empty filter, in input order.
 */
export function filterJobs<T extends Filterable>(jobs: T[], filters: JobFilters): T[] {
    return jobs.filter(
        (job) =>
            (filters.departments.length === 0 || filters.departments.includes(job.department)) &&
            (filters.locationGroups.length === 0 ||
                filters.locationGroups.includes(getLocationGroup(job.location))),
    );
}

/**
 * Read filters from `?department=…&location=…` query parameters.
 *
 * @param params - The URL search parameters to read.
 * @returns The selected departments and location groups.
 */
export function parseFilterParams(params: URLSearchParams): JobFilters {
    return {
        departments: params.getAll('department'),
        locationGroups: params.getAll('location'),
    };
}

/**
 * Serialize filters to query parameters (empty when nothing is selected).
 *
 * @param filters - The selected departments and location groups.
 * @returns Search parameters suitable for `?department=…&location=…`.
 */
export function buildFilterParams(filters: JobFilters): URLSearchParams {
    const params = new URLSearchParams();
    filters.departments.forEach((value) => params.append('department', value));
    filters.locationGroups.forEach((value) => params.append('location', value));
    return params;
}
