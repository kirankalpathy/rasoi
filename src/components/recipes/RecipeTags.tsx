import { Tag, Tooltip } from 'antd';
import { COURSE_OPTIONS, CUSTOM_CUISINE_COLOR, CUSTOM_CUISINE_ICON, DEFAULT_CUISINE_OPTIONS, DIETARY_CATEGORY_OPTIONS, SKILL_LEVEL_OPTIONS } from '../../config/recipeConfig';
import { Course, DietaryCategory } from '../../types/recipe';
import type { Recipe } from '../../types/recipe';
import { getTagColorProps } from '../../utils/color';
import { cn } from '../../utils/cn';

interface RecipeTagsProps {
  recipe: Recipe;
  size?: 'sm' | 'md';
  className?: string;
  showUserTags?: boolean;
  showAlsoKnownAs?: boolean;
}

export default function RecipeTags({ recipe, size = 'md', className, showUserTags = true, showAlsoKnownAs = true }: RecipeTagsProps) {
  const course = COURSE_OPTIONS.find((c) => c.value === recipe.course);
  const skill = SKILL_LEVEL_OPTIONS.find((s) => s.value === recipe.skillLevel);
  const diet = DIETARY_CATEGORY_OPTIONS.find((d) => d.value === recipe.dietaryCategory);
  const cuisine = recipe.cuisine ? (DEFAULT_CUISINE_OPTIONS.find((c) => c.name === recipe.cuisine) ?? { name: recipe.cuisine, icon: CUSTOM_CUISINE_ICON, color: CUSTOM_CUISINE_COLOR }) : null;
  const DietIcon = diet?.icon;
  const CourseIcon = course?.icon;
  const SkillIcon = skill?.icon;
  const CuisineIcon = cuisine?.icon;
  const cls = size === 'sm'
    ? '!m-0 !inline-flex !items-center !gap-1 !rounded-full !px-2 !py-0.5 !text-[11px] !leading-[18px]'
    : '!m-0 !inline-flex !items-center !gap-0.5 !rounded-full !px-2 !py-0.5 !text-[0.6875rem]';
  const iconSize = 12;

  const userTags = (recipe.tags ?? []).map((t) => t.trim()).filter(Boolean).slice(0, 3);
  const alsoKnownAs = (recipe.alsoKnownAs ?? []).map((t) => t.trim()).filter(Boolean).slice(0, 5);
  const hasSystemTags = (diet && diet.value !== DietaryCategory.Other) || (course && course.value !== Course.Other) || !!cuisine || !!skill;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      {showAlsoKnownAs && alsoKnownAs.length > 0 ? (
        <p className={cn('mb-2 text-rasoi-ink/55 dark:text-white/45', size === 'sm' ? 'text-[11px]' : 'text-xs')}>
          {alsoKnownAs.join(' • ')}
        </p>
      ) : null}
      {hasSystemTags ? (
        <div className="flex flex-wrap gap-1.5">
          {diet && diet.value !== DietaryCategory.Other && (
            <Tooltip title="Dietary Category">
              <Tag {...getTagColorProps(diet.color)} className={cls}>
                {DietIcon ? <DietIcon size={iconSize} /> : null}
                <span>{diet.label}</span>
              </Tag>
            </Tooltip>
          )}
          {course && course.value !== Course.Other && (
            <Tooltip title="Course">
              <Tag {...getTagColorProps(course.color)} className={cls}>
                {CourseIcon ? <CourseIcon size={iconSize} /> : null}
                <span>{course.label}</span>
              </Tag>
            </Tooltip>
          )}
          {cuisine ? (
            <Tooltip title="Cuisine">
              <Tag className={cls} style={{ borderColor: 'transparent' }}>
                {CuisineIcon ? <CuisineIcon size={iconSize} style={{ color: cuisine.color }} /> : null}
                <span>{cuisine.name}</span>
              </Tag>
            </Tooltip>
          ) : null}
          {skill && (
            <Tooltip title="Skill Level">
              <Tag {...getTagColorProps(skill.color)} className={cls}>
                {SkillIcon ? <SkillIcon size={iconSize} /> : null}
                <span>{skill.label}</span>
              </Tag>
            </Tooltip>
          )}
        </div>
      ) : null}
      {showUserTags && userTags.length > 0 ? (
        <p className={cn('mt-2 text-rasoi-ink/55 dark:text-white/45', size === 'sm' ? 'text-[11px]' : 'text-xs')}>
          <span className="font-medium">Tags: </span>
          {userTags.map((tag, i) => (
            <span key={tag.toLowerCase()}>
              <button
                type="button"
                className="cursor-pointer border-b border-dashed border-current bg-transparent p-0 text-inherit underline-offset-2 transition-colors hover:text-rasoi-primary dark:hover:text-rasoi-primary-hover"
                onClick={() => window.dispatchEvent(new CustomEvent('rasoi:search', { detail: { query: tag } }))}
              >
                #{tag}
              </button>
              {i < userTags.length - 1 ? ' • ' : ''}
            </span>
          ))}
        </p>
      ) : null}
    </div>
  );
}
