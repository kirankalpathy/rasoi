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
}

export default function RecipeTags({ recipe, size = 'md', className }: RecipeTagsProps) {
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
  const hasSystemTags = (diet && diet.value !== DietaryCategory.Other) || (course && course.value !== Course.Other) || !!cuisine || !!skill;

  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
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
      {userTags.length > 0 ? (
        <div className="flex flex-wrap gap-1.5">
          {userTags.map((tag) => {
            const cleanTag = tag.trim();
            return (
              <Tag key={cleanTag.toLowerCase()} {...getTagColorProps('#4A90D9')} className={cls}>
                <span className="font-semibold">#</span>
                <span>{cleanTag}</span>
              </Tag>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
