import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { JwtAuthPayload } from '../auth/strategies/jwt.strategy';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { Role } from '../generated/prisma/client';
import { QueryInventoryDto } from './dto/query-inventory.dto';
import { UpdateStockDto } from './dto/update-stock.dto';
import { InventoryService } from './inventory.service';
import { InventoryProduct } from './mappers/inventory.mapper';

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
