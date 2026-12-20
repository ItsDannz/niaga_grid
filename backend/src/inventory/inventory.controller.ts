import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy.js';
import { CurrentUser } from '../common/decorators/current-user.decorator.js';
import { Roles } from '../common/decorators/roles.decorator.js';
import { Role } from '../generated/prisma/client.js';
import { QueryInventoryDto } from './dto/query-inventory.dto.js';
import { UpdateStockDto } from './dto/update-stock.dto.js';
import { InventoryService } from './inventory.service.js';
import { InventoryProduct } from './mappers/inventory.mapper.js';

interface PaginatedInventory {
  data: InventoryProduct[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

@Controller('seller/inventory')
@Roles(Role.SELLER)
export class InventoryController {
  constructor(private readonly inventoryService: InventoryService) {}

  @Get()
  async list(
    @CurrentUser() user: JwtAuthPayload,
    @Query() query: QueryInventoryDto,
  ): Promise<PaginatedInventory> {
    return this.inventoryService.listInventory(user.userId, query);
  }

  @Patch(':id/stock')
  async updateStock(
    @CurrentUser() user: JwtAuthPayload,
    @Param('id') id: string,
    @Body() dto: UpdateStockDto,
  ): Promise<InventoryProduct> {
    return this.inventoryService.updateStock(user.userId, id, dto);
  }
}
