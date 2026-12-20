import { Controller, Get } from '@nestjs/common';
import { Public } from '../common/decorators/public.decorator.js';
import { CategoriesService } from './categories.service.js';
import { CategoryDto } from './category.mapper.js';

@Controller('categories')
export class CategoriesController {
  constructor(private readonly categoriesService: CategoriesService) {}

  @Public()
  @Get()
  async findAll(): Promise<{ data: CategoryDto[] }> {
    return { data: await this.categoriesService.findAll() };
  }
}
