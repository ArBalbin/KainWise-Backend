import { applyDecorators } from '@nestjs/common';
import { Transform, Type } from 'class-transformer';
import { ArrayUnique, IsArray, IsIn, IsNumber, IsOptional, Min } from 'class-validator';
import { ALLERGENS, MEAL_TYPES, TAGS } from './constants';

/** Lowercases/trims each item; also accepts "a,b" (handy for query strings). */
const normalise = ({ value }: { value: unknown }) => {
  const list = typeof value === 'string' ? value.split(',') : value;
  return Array.isArray(list) ? list.map((v) => (typeof v === 'string' ? v.trim().toLowerCase() : v)).filter((v) => v !== '') : list;
};

const listField = (allowed: readonly string[], name: string) =>
  applyDecorators(
    IsOptional(),
    Transform(normalise),
    IsArray(),
    ArrayUnique(),
    IsIn(allowed, { each: true, message: `${name} must only contain: ${allowed.join(', ')}` }),
  );

export const AllergensField = () => listField(ALLERGENS, 'allergens');
export const TagsField = () => listField(TAGS, 'tags');
export const MealTypesField = () => listField(MEAL_TYPES, 'mealTypes');

/** Nutrition per serving. Unknown keys are rejected by the global ValidationPipe. */
export class NutritionDto {
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) calories?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) protein?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) carbs?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) fat?: number;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(0) fiber?: number;
}
